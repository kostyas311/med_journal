'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import AdminLayout from '../../components/AdminLayout'
import { api } from '../../lib/api'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

const JOURNAL_ICONS: Record<string, string> = {
  CLEANING: '🧹', GENERAL_CLEANING: '🫧', LAMP: '💡',
  TEMP_HUMIDITY: '🌡️', REFRIGERATION: '❄️', ALCOHOL: '🧴',
  WASTE: '🗑️', EMERGENCY: '⚠️',
}

export default function EntriesPage() {
  const [page, setPage] = useState(1)
  const [templateId, setTemplateId] = useState('')
  const [locationId, setLocationId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const { data: templates } = useQuery({ queryKey: ['templates'], queryFn: () => api.get<any[]>('/templates') })
  const { data: locations } = useQuery({ queryKey: ['locations'], queryFn: () => api.get<any[]>('/locations') })

  const params = new URLSearchParams({ page: String(page), limit: '20' })
  if (templateId) params.set('templateId', templateId)
  if (locationId) params.set('locationId', locationId)
  if (from) params.set('from', new Date(from).toISOString())
  if (to) params.set('to', new Date(to + 'T23:59:59').toISOString())

  const { data: entriesPage, isLoading } = useQuery({
    queryKey: ['entries', page, templateId, locationId, from, to],
    queryFn: () => api.get<any>(`/entries?${params.toString()}`),
  })

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Записи журналов</h1>
          <a href="/exports" className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-800 transition">
            📁 Экспорт
          </a>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Журнал</label>
            <select value={templateId} onChange={e => { setTemplateId(e.target.value); setPage(1) }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Все журналы</option>
              {templates?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Помещение</label>
            <select value={locationId} onChange={e => { setLocationId(e.target.value); setPage(1) }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Все помещения</option>
              {locations?.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">С</label>
            <input type="date" value={from} onChange={e => { setFrom(e.target.value); setPage(1) }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">По</label>
            <input type="date" value={to} onChange={e => { setTo(e.target.value); setPage(1) }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex items-end">
            <button onClick={() => { setTemplateId(''); setLocationId(''); setFrom(''); setTo(''); setPage(1) }}
              className="text-sm text-gray-500 hover:text-gray-900 border border-gray-200 rounded-lg px-3 py-2">
              Сбросить
            </button>
          </div>
        </div>

        {/* Results count */}
        <div className="text-sm text-gray-500 mb-3">{entriesPage ? `${entriesPage.total} записей` : ''}</div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500">Журнал</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500">Помещение</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500">Сотрудник</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500">Дата</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">Загрузка...</td></tr>
              ) : (entriesPage?.data ?? []).map((e: any) => (
                <tr key={e.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => window.location.href = `/entries/${e.id}`}>
                  <td className="px-6 py-4">
                    <span className="mr-2">{JOURNAL_ICONS[e.template?.type] ?? '📝'}</span>
                    <span className="text-sm font-medium">{e.template?.name}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{e.location?.name ?? '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{e.performedBy?.name ?? '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {format(new Date(e.createdAt), 'd MMM yyyy HH:mm', { locale: ru })}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={e.status} />
                  </td>
                </tr>
              ))}
              {!isLoading && !entriesPage?.data?.length && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">Нет записей</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {entriesPage && entriesPage.totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
              className="px-4 py-2 text-sm border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">
              ← Назад
            </button>
            <span className="px-4 py-2 text-sm text-gray-600">{page} / {entriesPage.totalPages}</span>
            <button disabled={page === entriesPage.totalPages} onClick={() => setPage(p => p + 1)}
              className="px-4 py-2 text-sm border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">
              Вперёд →
            </button>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    SYNCED: { label: 'Синхр.', cls: 'bg-green-100 text-green-700' },
    QUEUED: { label: 'Очередь', cls: 'bg-yellow-100 text-yellow-700' },
    SYNC_ERROR: { label: 'Ошибка', cls: 'bg-red-100 text-red-700' },
    CONFLICT: { label: 'Конфликт', cls: 'bg-orange-100 text-orange-700' },
    DRAFT: { label: 'Черновик', cls: 'bg-gray-100 text-gray-600' },
  }
  const s = map[status] ?? { label: status, cls: 'bg-gray-100 text-gray-600' }
  return <span className={`px-2 py-1 rounded-full text-xs font-semibold ${s.cls}`}>{s.label}</span>
}
