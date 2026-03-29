import { create } from 'zustand'
import NetInfo from '@react-native-community/netinfo'
import { db } from '../db/database'
import { api } from '../api/client'

interface SyncState {
  isOnline: boolean
  isSyncing: boolean
  pendingCount: number
  errorCount: number
  conflictCount: number
  lastSyncedAt: Date | null

  setOnline: (online: boolean) => void
  refreshCounts: () => Promise<void>
  sync: () => Promise<void>
  retryEntry: (localId: string) => Promise<void>
}

export const useSyncStore = create<SyncState>((set, get) => ({
  isOnline: true,
  isSyncing: false,
  pendingCount: 0,
  errorCount: 0,
  conflictCount: 0,
  lastSyncedAt: null,

  setOnline: (online) => {
    set({ isOnline: online })
    if (online) get().sync()
  },

  refreshCounts: async () => {
    const [pending, errors, conflicts] = await Promise.all([
      db.countByStatus('QUEUED'),
      db.countByStatus('SYNC_ERROR'),
      db.countByStatus('CONFLICT'),
    ])
    set({ pendingCount: pending, errorCount: errors, conflictCount: conflicts })
  },

  sync: async () => {
    const { isOnline, isSyncing } = get()
    if (!isOnline || isSyncing) return

    set({ isSyncing: true })
    try {
      const queued = await db.getByStatus('QUEUED')
      if (queued.length === 0) {
        set({ isSyncing: false })
        return
      }

      const items = queued.map(e => ({
        localId: e.localId,
        templateId: e.templateId,
        locationId: e.locationId,
        equipmentId: e.equipmentId,
        data: JSON.parse(e.data),
        createdAt: e.createdAt,
        updatedAt: e.updatedAt,
      }))

      const result = await api.post<{
        accepted: Array<{ localId: string; serverId: string }>
        conflicts: Array<{ localId: string; serverVersion: any }>
        errors: Array<{ localId: string; reason: string }>
      }>('/sync/push', { entries: items })

      for (const a of result.accepted) {
        await db.updateStatus(a.localId, 'SYNCED', a.serverId)
      }
      for (const c of result.conflicts) {
        await db.updateStatus(c.localId, 'CONFLICT')
        await db.setConflictData(c.localId, JSON.stringify(c.serverVersion))
      }
      for (const e of result.errors) {
        await db.incrementRetry(e.localId)
      }

      set({ lastSyncedAt: new Date() })
    } catch (err) {
      console.warn('Sync failed:', err)
    } finally {
      set({ isSyncing: false })
      get().refreshCounts()
    }
  },

  retryEntry: async (localId) => {
    await db.updateStatus(localId, 'QUEUED')
    get().sync()
  },
}))

// Init network listener
let netInfoUnsubscribe: (() => void) | null = null

export function initNetworkListener(store: typeof useSyncStore) {
  if (netInfoUnsubscribe) return
  netInfoUnsubscribe = NetInfo.addEventListener(state => {
    store.getState().setOnline(state.isConnected ?? false)
  })
}
