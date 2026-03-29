import { z } from 'zod'

export const SyncStatusSchema = z.object({
  isOnline: z.boolean(),
  pendingCount: z.number(),
  errorCount: z.number(),
  conflictCount: z.number(),
  lastSyncedAt: z.string().datetime().nullable(),
  isSyncing: z.boolean(),
})
export type SyncStatus = z.infer<typeof SyncStatusSchema>
