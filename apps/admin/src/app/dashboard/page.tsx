'use client'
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

export default function DashboardPage() {
  const { data: entriesPage } = useQuery({
    queryKey: ['entries-recent'],
    queryFn: () => api.get<any>('/entries?limit=10&page=1'),
  })
  const { data: users } = useQuery({
    queryKey: ['users-count'],
    queryFn: () => api.get<any>('/users?limit=1'),
  })
  const { data: templates } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.get<any[]>('/templates?isActive=true'),
  })

  const total = entriesPage?.total ?? '—'
  const userCount = users?.total ?? '—'
  const templateCount = templates?.length ?? '—'

  return (
    <AdminLayout>
      <div className="p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Дашборд</h1>
        <p className="text-gray-500 mb-8">{format(new Date(), 'EEEE, d MMMM yyyy', { locale: ru })}</p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <StatCard label="Всего записей" value={total} icon="📋" color="blue" />
          <StatCard label="Пользователей" value={userCount} icon="👥" color="green" />
          <StatCard label="Журналов" value={templateCount} icon="📂" color="purple" />
        </div>

        {/* Recent entries */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
            <h2 className="font-semibold text-gray-900">Последние записи</h2>
            <a href="/entries" className="text-sm text-blue-600 hover:underline">Все записи →</a>
          </div>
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
              {(entriesPage?.data ?? []).map((e: any) => (
                <tr key={e.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <span className="mr-2">{JOURNAL_ICONS[e.template?.type] ?? '📝'}</span>
                    <span className="text-sm font-medium text-gray-900">{e.template?.name}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{e.location?.name ?? '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{e.performedBy?.name ?? '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {format(new Date(e.createdAt), 'd MMM HH:mm', { locale: ru })}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={e.status} />
                  </td>
                </tr>
              ))}
              {!entriesPage?.data?.length && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">Записей нет</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}

function StatCard({ label, value, icon, color }: { label: string; value: any; icon: string; color: string }) {
  const colors = {
    blue: 'bg-blue-50 border-blue-100',
    green: 'bg-green-50 border-green-100',
    purple: 'bg-purple-50 border-purple-100',
  }
  return (
    <div className={`rounded-xl border p-6 ${colors[color as keyof typeof colors]}`}>
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-3xl font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-500 mt-1">{label}</div>
    </div>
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
