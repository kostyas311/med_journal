// In-memory store — SQLite is skipped for Expo Go compatibility.
// Data is lost on app restart; persistence will be added in a dev build.

export interface LocalEntry {
  id: string
  localId: string
  serverId?: string
  templateId: string
  locationId: string
  equipmentId?: string
  data: string
  status: string
  retryCount: number
  conflictData?: string
  createdAt: string
  updatedAt: string
  syncedAt?: string
}

const entries: LocalEntry[] = []
const templates: any[] = []
const locations: any[] = []
const equipment: any[] = []
const settings: Record<string, string> = {}

export async function initDatabase(): Promise<void> {
  // no-op for in-memory store
}

async function createEntry(entry: Omit<LocalEntry, 'retryCount'>): Promise<void> {
  if (entries.find(e => e.localId === entry.localId)) return
  entries.push({ ...entry, retryCount: 0 })
}

async function getAllEntries(limit = 50, offset = 0, filters?: {
  templateId?: string
  locationId?: string
  from?: string
  to?: string
}): Promise<LocalEntry[]> {
  let result = [...entries]
  if (filters?.templateId) result = result.filter(e => e.templateId === filters.templateId)
  if (filters?.locationId) result = result.filter(e => e.locationId === filters.locationId)
  if (filters?.from) result = result.filter(e => e.createdAt >= filters.from!)
  if (filters?.to) result = result.filter(e => e.createdAt <= filters.to!)
  result.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return result.slice(offset, offset + limit)
}

async function getByStatus(status: string): Promise<LocalEntry[]> {
  return entries.filter(e => e.status === status).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

async function countByStatus(status: string): Promise<number> {
  return entries.filter(e => e.status === status).length
}

async function updateStatus(localId: string, status: string, serverId?: string): Promise<void> {
  const e = entries.find(e => e.localId === localId)
  if (!e) return
  e.status = status
  e.updatedAt = new Date().toISOString()
  if (serverId) { e.serverId = serverId; e.syncedAt = new Date().toISOString() }
}

async function setConflictData(localId: string, conflictData: string): Promise<void> {
  const e = entries.find(e => e.localId === localId)
  if (e) e.conflictData = conflictData
}

async function incrementRetry(localId: string): Promise<void> {
  const e = entries.find(e => e.localId === localId)
  if (!e) return
  e.retryCount += 1
  e.status = e.retryCount >= 5 ? 'SYNC_ERROR' : 'QUEUED'
}

async function updateEntryData(localId: string, data: string): Promise<void> {
  const e = entries.find(e => e.localId === localId)
  if (!e) return
  e.data = data
  e.status = 'QUEUED'
  e.updatedAt = new Date().toISOString()
}

async function getEntryByLocalId(localId: string): Promise<LocalEntry | null> {
  return entries.find(e => e.localId === localId) ?? null
}

async function cacheTemplates(data: any[]): Promise<void> {
  templates.length = 0
  templates.push(...data)
}

async function getCachedTemplates(): Promise<any[]> {
  return [...templates]
}

async function cacheLocations(data: any[]): Promise<void> {
  locations.length = 0
  locations.push(...data)
}

async function getCachedLocations(): Promise<any[]> {
  return [...locations]
}

async function cacheEquipment(data: any[]): Promise<void> {
  equipment.length = 0
  equipment.push(...data)
}

async function getCachedEquipment(): Promise<any[]> {
  return [...equipment]
}

async function getSetting(key: string): Promise<string | null> {
  return settings[key] ?? null
}

async function setSetting(key: string, value: string): Promise<void> {
  settings[key] = value
}

export const db = {
  createEntry,
  getAllEntries,
  getByStatus,
  countByStatus,
  updateStatus,
  setConflictData,
  incrementRetry,
  updateEntryData,
  getEntryByLocalId,
  cacheTemplates,
  getCachedTemplates,
  cacheLocations,
  getCachedLocations,
  cacheEquipment,
  getCachedEquipment,
  getSetting,
  setSetting,
}
