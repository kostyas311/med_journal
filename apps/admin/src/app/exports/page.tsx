'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import AdminLayout from '../../components/AdminLayout'
import { api, BASE_URL } from '../../lib/api'

export default function ExportsPage() {
  const [templateId, setTemplateId] = useState('')
  const [locationId, setLocationId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [format, setFormat] = useState<'pdf' | 'xlsx'>('xlsx')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const { data: templates } = useQuery({ queryKey: ['templates'], queryFn: () => api.get<any[]>('/templates') })
  const { data: locations } = useQuery({ queryKey: ['locations'], queryFn: () => api.get<any[]>('/locations') })

  const handleExport = async () => {
    if (!templateId || !from || !to) {
      setError('Выберите журнал и период')
      return
    }
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const result = await api.post<any>('/exports/generate', {
        templateId,
        from: new Date(from).toISOString(),
        to: new Date(to + 'T23:59:59').toISOString(),
        locationId: locationId || undefined,
        format,
      })
      // Trigger download
      const link = document.createElement('a')
      link.href = `${BASE_URL.replace('/api/v1', '')}${result.url}`
      link.download = result.filename
      link.click()
      setSuccess(`Файл "${result.filename}" скачан`)
    } catch (e: any) {
      setError(e.message ?? 'Ошибка генерации')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminLayout>
      <div className="p-8 max-w-2xl">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Экспорт журналов</h1>
        <p className="text-gray-500 mb-8">Выберите журнал, период и формат для выгрузки</p>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
          {/* Journal */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Журнал *</label>
            <select value={templateId} onChange={e => setTemplateId(e.target.value)}
              className="w-full h-11 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">— Выберите журнал —</option>
              {templates?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Помещение</label>
            <select value={locationId} onChange={e => setLocationId(e.target.value)}
              className="w-full h-11 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Все помещения</option>
              {locations?.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          {/* Period */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">С *</label>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)}
                className="w-full h-11 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">По *</label>
              <input type="date" value={to} onChange={e => setTo(e.target.value)}
                className="w-full h-11 border border-gray-200 rounded-lg px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          {/* Format */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Формат</label>
            <div className="flex gap-3">
              {[{ val: 'xlsx', label: '📊 XLSX (Excel)', desc: 'Таблица данных' },
                { val: 'pdf', label: '📄 PDF (Печать)', desc: 'Форма для печати' }].map(f => (
                <button key={f.val} onClick={() => setFormat(f.val as any)}
                  className={`flex-1 p-4 rounded-xl border-2 text-left transition
                    ${format === f.val ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <div className="font-semibold text-sm text-gray-900">{f.label}</div>
                  <div className="text-xs text-gray-500 mt-1">{f.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg border border-red-200">{error}</div>}
          {success && <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg border border-green-200">✓ {success}</div>}

          <button onClick={handleExport} disabled={loading}
            className="w-full h-12 bg-blue-700 text-white font-bold rounded-lg hover:bg-blue-800 transition disabled:opacity-50">
            {loading ? 'Генерация...' : '⬇ Скачать'}
          </button>
        </div>
      </div>
    </AdminLayout>
  )
}
