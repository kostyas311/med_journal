import { z } from 'zod'

export const EntryStatusSchema = z.enum([
  'DRAFT',
  'QUEUED',
  'SYNCED',
  'SYNC_ERROR',
  'CONFLICT',
])
export type EntryStatus = z.infer<typeof EntryStatusSchema>

export const JournalEntrySchema = z.object({
  id: z.string().uuid(),
  localId: z.string().uuid(),         // генерируется на клиенте
  templateId: z.string().uuid(),
  locationId: z.string().uuid(),
  equipmentId: z.string().uuid().nullable().optional(),
  performedById: z.string().uuid(),
  performedByName: z.string(),        // денормализовано для быстрого отображения
  data: z.record(z.string(), z.unknown()),
  status: EntryStatusSchema,
  isCancelled: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  syncedAt: z.string().datetime().nullable().optional(),
})
export type JournalEntry = z.infer<typeof JournalEntrySchema>

export const CreateEntrySchema = z.object({
  localId: z.string().uuid(),
  templateId: z.string().uuid(),
  locationId: z.string().uuid(),
  equipmentId: z.string().uuid().optional(),
  data: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
})
export type CreateEntry = z.infer<typeof CreateEntrySchema>

export const UpdateEntrySchema = z.object({
  data: z.record(z.string(), z.unknown()),
  reason: z.string().optional(), // комментарий к изменению
})
export type UpdateEntry = z.infer<typeof UpdateEntrySchema>

export const EntryRevisionSchema = z.object({
  id: z.string().uuid(),
  entryId: z.string().uuid(),
  revision: z.number(),
  dataBefore: z.record(z.string(), z.unknown()),
  dataAfter: z.record(z.string(), z.unknown()),
  changedById: z.string().uuid(),
  changedByName: z.string(),
  changedAt: z.string().datetime(),
  reason: z.string().nullable().optional(),
})
export type EntryRevision = z.infer<typeof EntryRevisionSchema>

// Filters

export const EntryFiltersSchema = z.object({
  templateId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  performedById: z.string().uuid().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  status: EntryStatusSchema.optional(),
  search: z.string().optional(),
  page: z.number().default(1),
  limit: z.number().default(20),
})
export type EntryFilters = z.infer<typeof EntryFiltersSchema>

// Sync

export const SyncPushItemSchema = z.object({
  localId: z.string().uuid(),
  templateId: z.string().uuid(),
  locationId: z.string().uuid(),
  equipmentId: z.string().uuid().optional(),
  data: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})
export type SyncPushItem = z.infer<typeof SyncPushItemSchema>

export const SyncPushRequestSchema = z.object({
  entries: z.array(SyncPushItemSchema),
})
export type SyncPushRequest = z.infer<typeof SyncPushRequestSchema>

export const SyncPushResponseSchema = z.object({
  accepted: z.array(z.object({ localId: z.string(), serverId: z.string() })),
  conflicts: z.array(z.object({ localId: z.string(), serverVersion: z.unknown() })),
  errors: z.array(z.object({ localId: z.string(), reason: z.string() })),
})
export type SyncPushResponse = z.infer<typeof SyncPushResponseSchema>
