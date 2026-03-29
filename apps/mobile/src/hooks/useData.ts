import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { db } from '../db/database'

export function useTemplates() {
  return useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      try {
        const templates = await api.get<any[]>('/templates?isActive=true')
        await db.cacheTemplates(templates)
        return templates
      } catch {
        return db.getCachedTemplates()
      }
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useLocations() {
  return useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      try {
        const locations = await api.get<any[]>('/locations?isActive=true')
        await db.cacheLocations(locations)
        return locations
      } catch {
        return db.getCachedLocations()
      }
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useEquipment(locationId?: string) {
  return useQuery({
    queryKey: ['equipment', locationId],
    queryFn: async () => {
      try {
        const url = locationId ? `/equipment?locationId=${locationId}&isActive=true` : '/equipment?isActive=true'
        const items = await api.get<any[]>(url)
        await db.cacheEquipment(items)
        return items
      } catch {
        const cached = await db.getCachedEquipment()
        return locationId ? cached.filter((e: any) => e.locationId === locationId) : cached
      }
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useEntries(filters?: {
  templateId?: string
  locationId?: string
  from?: string
  to?: string
  page?: number
}) {
  return useQuery({
    queryKey: ['entries', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters?.templateId) params.set('templateId', filters.templateId)
      if (filters?.locationId) params.set('locationId', filters.locationId)
      if (filters?.from) params.set('from', filters.from)
      if (filters?.to) params.set('to', filters.to)
      params.set('page', String(filters?.page ?? 1))
      params.set('limit', '30')
      return api.get<{ data: any[]; total: number; page: number; totalPages: number }>(
        `/entries?${params.toString()}`
      )
    },
    staleTime: 30 * 1000,
  })
}

export function useEntry(id: string) {
  return useQuery({
    queryKey: ['entry', id],
    queryFn: () => api.get<any>(`/entries/${id}`),
    enabled: !!id,
  })
}

export function useCreateEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: any) => api.post<any>('/entries', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entries'] })
    },
  })
}

export function useUpdateEntry(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { data: any; reason?: string }) => api.patch<any>(`/entries/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entry', id] })
      qc.invalidateQueries({ queryKey: ['entries'] })
    },
  })
}
