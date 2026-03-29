import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common'
import { Role } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { CreateEntryDto, UpdateEntryDto, EntryFiltersDto } from './dto/entries.dto'
import { paginate } from '../../common/dto/pagination.dto'

const ENTRY_INCLUDE = {
  template: { select: { id: true, name: true, type: true } },
  location: { select: { id: true, name: true } },
  equipment: { select: { id: true, name: true } },
  performedBy: { select: { id: true, name: true } },
}

@Injectable()
export class EntriesService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string, role: Role, filters: EntryFiltersDto) {
    const { page, limit, templateId, locationId, performedById, from, to, search } = filters
    const skip = (page - 1) * limit

    const where: any = {
      isCancelled: false,
      ...(role === 'EMPLOYEE' ? { performedById: userId } : {}),
      ...(templateId ? { templateId } : {}),
      ...(locationId ? { locationId } : {}),
      ...(performedById && role === 'ADMIN' ? { performedById } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    }

    if (search) {
      where.OR = [
        { data: { path: [], string_contains: search } },
        { location: { name: { contains: search, mode: 'insensitive' } } },
        { performedBy: { name: { contains: search, mode: 'insensitive' } } },
      ]
    }

    const [data, total] = await Promise.all([
      this.prisma.journalEntry.findMany({
        where,
        skip,
        take: limit,
        include: ENTRY_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.journalEntry.count({ where }),
    ])

    return paginate(data, total, page, limit)
  }

  async findOne(id: string, userId: string, role: Role) {
    const entry = await this.prisma.journalEntry.findUnique({
      where: { id },
      include: { ...ENTRY_INCLUDE, revisions: { include: { changedBy: { select: { id: true, name: true } } }, orderBy: { revision: 'desc' } } },
    })
    if (!entry) throw new NotFoundException('Запись не найдена')
    if (role === 'EMPLOYEE' && entry.performedById !== userId) {
      throw new ForbiddenException('Нет доступа к этой записи')
    }
    return entry
  }

  async create(userId: string, dto: CreateEntryDto) {
    // Idempotent по localId
    const existing = await this.prisma.journalEntry.findUnique({ where: { localId: dto.localId } })
    if (existing) return existing

    return this.prisma.journalEntry.create({
      data: {
        localId: dto.localId,
        templateId: dto.templateId,
        locationId: dto.locationId,
        equipmentId: dto.equipmentId,
        performedById: userId,
        data: dto.data,
        status: 'SYNCED',
        createdAt: new Date(dto.createdAt),
        syncedAt: new Date(),
      },
      include: ENTRY_INCLUDE,
    })
  }

  async update(id: string, userId: string, role: Role, dto: UpdateEntryDto) {
    const entry = await this.findOne(id, userId, role)

    if (role === 'EMPLOYEE' && entry.performedById !== userId) {
      throw new ForbiddenException('Нет доступа к редактированию')
    }

    // Подсчитываем номер ревизии
    const revisionCount = await this.prisma.entryRevision.count({ where: { entryId: id } })

    // Транзакция: обновить запись + создать ревизию
    const [updated] = await this.prisma.$transaction([
      this.prisma.journalEntry.update({
        where: { id },
        data: { data: dto.data, serverVersion: { increment: 1 } },
        include: ENTRY_INCLUDE,
      }),
      this.prisma.entryRevision.create({
        data: {
          entryId: id,
          revision: revisionCount + 1,
          dataBefore: entry.data as any,
          dataAfter: dto.data,
          changedById: userId,
          reason: dto.reason,
        },
      }),
    ])

    return updated
  }

  async cancel(id: string, userId: string) {
    const entry = await this.prisma.journalEntry.findUnique({ where: { id } })
    if (!entry) throw new NotFoundException('Запись не найдена')
    return this.prisma.journalEntry.update({
      where: { id },
      data: { isCancelled: true, cancelledById: userId, cancelledAt: new Date() },
    })
  }

  async getRevisions(id: string, userId: string, role: Role) {
    await this.findOne(id, userId, role)
    return this.prisma.entryRevision.findMany({
      where: { entryId: id },
      include: { changedBy: { select: { id: true, name: true } } },
      orderBy: { revision: 'desc' },
    })
  }
}
