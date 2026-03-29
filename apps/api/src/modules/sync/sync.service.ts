import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

export interface SyncPushItem {
  localId: string
  templateId: string
  locationId: string
  equipmentId?: string
  data: Record<string, any>
  createdAt: string
  updatedAt: string
}

export interface SyncPushResult {
  accepted: Array<{ localId: string; serverId: string }>
  conflicts: Array<{ localId: string; serverVersion: any }>
  errors: Array<{ localId: string; reason: string }>
}

@Injectable()
export class SyncService {
  constructor(private prisma: PrismaService) {}

  async push(userId: string, entries: SyncPushItem[]): Promise<SyncPushResult> {
    const result: SyncPushResult = { accepted: [], conflicts: [], errors: [] }

    for (const item of entries) {
      try {
        // Check idempotency by localId
        const existing = await this.prisma.journalEntry.findUnique({
          where: { localId: item.localId },
        })

        if (existing) {
          // Entry already on server — check for conflict
          const clientUpdatedAt = new Date(item.updatedAt)
          if (existing.updatedAt > clientUpdatedAt && existing.performedById !== userId) {
            result.conflicts.push({ localId: item.localId, serverVersion: existing.data })
          } else {
            // Client is newer or same user — accept as update
            await this.prisma.journalEntry.update({
              where: { id: existing.id },
              data: { data: item.data, updatedAt: new Date(), syncedAt: new Date() },
            })
            result.accepted.push({ localId: item.localId, serverId: existing.id })
          }
        } else {
          // New entry — create
          const created = await this.prisma.journalEntry.create({
            data: {
              localId: item.localId,
              templateId: item.templateId,
              locationId: item.locationId,
              equipmentId: item.equipmentId,
              performedById: userId,
              data: item.data,
              status: 'SYNCED',
              createdAt: new Date(item.createdAt),
              syncedAt: new Date(),
            },
          })
          result.accepted.push({ localId: item.localId, serverId: created.id })
        }
      } catch (err: any) {
        result.errors.push({ localId: item.localId, reason: err?.message ?? 'Unknown error' })
      }
    }

    return result
  }
}
