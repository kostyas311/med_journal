'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import AdminLayout from '../../../components/AdminLayout'
import { api } from '../../../lib/api'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  SYNCED: { label: 'Синхронизирована', cls: 'bg-green-100 text-green-700' },
  QUEUED: { label: 'В очереди', cls: 'bg-yellow-100 text-yellow-700' },
  SYNC_ERROR: { label: 'Ошибка синхронизации', cls: 'bg-red-100 text-red-700' },
  CONFLICT: { label: 'Конфликт', cls: 'bg-orange-100 text-orange-700' },
}

export default function EntryDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const qc = useQueryClient()

  const { data: entry, isLoading, error } = useQuery({
    queryKey: ['entry', params.id],
    queryFn: () => api.get<any>(`/entries/${params.id}`),
    enabled: !!params.id,
  })

  const cancelMutation = useMutation({
    mutationFn: () => api.delete(`/entries/${params.id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entry', params.id] })
      qc.invalidateQueries({ queryKey: ['entries'] })
    },
  })

  const handleCancel = () => {
    if (!confirm('Аннулировать запись? Это действие необратимо.')) return
    cancelMutation.mutate()
  }

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="p-8 text-center text-gray-500">Загрузка...</div>
      </AdminLayout>
    )
  }

  if (error || !entry) {
    return (
      <AdminLayout>
        <div className="p-8">
          <div className="text-red-600">Запись не найдена</div>
          <button onClick={() => router.back()} className="mt-4 text-sm text-blue-700 hover:underline">← Назад</button>
        </div>
      </AdminLayout>
    )
  }

  const data: Record<string, any> = entry.data ?? {}
  const fields: any[] = entry.template?.fields ?? []
  const revisions: any[] = entry.revisions ?? []
  const statusStyle = STATUS_LABELS[entry.status] ?? { label: entry.status, cls: 'bg-gray-100 text-gray-600' }

  return (
    <AdminLayout>
      <div className="p-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => router.back()} className="text-sm text-gray-500 hover:text-gray-900">
            ← Назад
          </button>
          <h1 className="text-2xl font-bold text-gray-900 flex-1">
            {entry.template?.name ?? 'Запись журнала'}
          </h1>
          {!entry.isCancelled && (
            <button
              onClick={handleCancel}
              disabled={cancelMutation.isPending}
              className="px-4 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
            >
              Аннулировать
            </button>
          )}
        </div>

        {entry.isCancelled && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-semibold">
            ⛔ Запись аннулирована
          </div>
        )}

        {/* Meta */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Информация</h2>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-gray-500 mb-1">Помещение</dt>
              <dd className="font-medium text-gray-900">{entry.location?.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 mb-1">Сотрудник</dt>
              <dd className="font-medium text-gray-900">{entry.performedBy?.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 mb-1">Дата создания</dt>
              <dd className="font-medium text-gray-900">
                {format(new Date(entry.createdAt), 'd MMMM yyyy, HH:mm', { locale: ru })}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 mb-1">Статус</dt>
              <dd>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusStyle.cls}`}>
                  {statusStyle.label}
                </span>
              </dd>
            </div>
            {entry.equipment && (
              <div>
                <dt className="text-xs text-gray-500 mb-1">Оборудование</dt>
                <dd className="font-medium text-gray-900">{entry.equipment.name}</dd>
              </div>
            )}
          </dl>
        </div>

        {/* Field data */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Данные записи</h2>
          <div className="divide-y divide-gray-100">
            {fields.map((field: any) => {
              const val = data[field.key]
              if (val === undefined || val === null || val === '') return null
              let displayVal = String(val)
              if (Array.isArray(val)) {
                displayVal = val.map((v: string) =>
                  (field.options ?? []).find((o: any) => o.value === v)?.label ?? v
                ).join(', ')
              } else if (field.options) {
                const opt = (field.options as any[]).find(o => o.value === val)
                if (opt) displayVal = opt.label
              }
              return (
                <div key={field.key} className="flex justify-between py-3">
                  <span className="text-sm text-gray-500">{field.label}</span>
                  <span className="text-sm font-medium text-gray-900 text-right max-w-xs">
                    {displayVal}{field.unit ? ` ${field.unit}` : ''}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Revision history */}
        {revisions.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
              История изменений ({revisions.length})
            </h2>
            <div className="space-y-4">
              {revisions.map((rev: any) => (
                <div key={rev.id} className="border-l-4 border-blue-200 pl-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-gray-900">{rev.changedBy?.name}</span>
                    <span className="text-xs text-gray-500">
                      {format(new Date(rev.changedAt), 'd MMM yyyy HH:mm', { locale: ru })}
                    </span>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                      v{rev.revision}
                    </span>
                  </div>
                  {rev.reason && (
                    <p className="text-sm text-gray-600 italic">"{rev.reason}"</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
