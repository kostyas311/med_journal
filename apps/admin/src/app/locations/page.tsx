'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import AdminLayout from '../../components/AdminLayout'
import { api } from '../../lib/api'

export default function LocationsPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', code: '', description: '' })
  const [formError, setFormError] = useState('')

  const { data: locations } = useQuery({ queryKey: ['locations-all'], queryFn: () => api.get<any[]>('/locations') })

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/locations', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['locations-all'] }); setShowForm(false); setForm({ name: '', code: '', description: '' }) },
    onError: (e: any) => setFormError(e.message),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => api.patch(`/locations/${id}`, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['locations-all'] }),
  })

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Помещения</h1>
          <button onClick={() => setShowForm(true)}
            className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-800">
            + Добавить
          </button>
        </div>

        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl p-8 w-full max-w-md">
              <h2 className="text-xl font-bold mb-6">Новое помещение</h2>
              <div className="space-y-4">
                {[{ k: 'name', l: 'Название *' }, { k: 'code', l: 'Код (напр. 106)' }, { k: 'description', l: 'Описание' }].map(f => (
                  <div key={f.k}>
                    <label className="block text-sm font-semibold text-gray-600 mb-1">{f.l}</label>
                    <input value={(form as any)[f.k]} onChange={e => setForm(fm => ({ ...fm, [f.k]: e.target.value }))}
                      className="w-full h-11 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                ))}
                {formError && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{formError}</div>}
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowForm(false)} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm text-gray-600">Отмена</button>
                <button onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}
                  className="flex-1 bg-blue-700 text-white rounded-lg py-2 text-sm font-semibold disabled:opacity-50">
                  Создать
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500">Название</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500">Код</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500">Статус</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(locations ?? []).map((l: any) => (
                <tr key={l.id} className={`hover:bg-gray-50 ${!l.isActive ? 'opacity-50' : ''}`}>
                  <td className="px-6 py-4 font-medium text-gray-900">🏥 {l.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{l.code ?? '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold
                      ${l.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {l.isActive ? 'Активно' : 'Отключено'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button onClick={() => toggleMutation.mutate({ id: l.id, isActive: !l.isActive })}
                      className="text-xs text-gray-500 hover:text-gray-900 border border-gray-200 rounded px-2 py-1">
                      {l.isActive ? 'Отключить' : 'Включить'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}
