'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import AdminLayout from '../../components/AdminLayout'
import { api } from '../../lib/api'

const JOURNAL_ICONS: Record<string, string> = {
  CLEANING_CURRENT: '🧹',
  GENERAL_CLEANING: '🫧',
  BACTERICIDAL_LAMP: '💡',
  TEMP_HUMIDITY: '🌡️',
  REFRIGERATION: '❄️',
  ALCOHOL: '🧴',
  WASTE: '🗑️',
  EMERGENCY: '⚠️',
}

export default function TemplatesPage() {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<any>(null)

  const { data: templates } = useQuery({
    queryKey: ['templates-all'],
    queryFn: () => api.get<any[]>('/templates'),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/templates/${id}`, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates-all'] }),
  })

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Шаблоны журналов</h1>
            <p className="text-sm text-gray-500 mt-1">Управление конфигурацией журналов учёта</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {(templates ?? []).map((t: any) => (
            <div key={t.id}
              className={`bg-white rounded-xl border border-gray-200 p-6 cursor-pointer hover:border-blue-300 transition ${selected?.id === t.id ? 'border-blue-500 ring-2 ring-blue-100' : ''}`}
              onClick={() => setSelected(selected?.id === t.id ? null : t)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-3xl">{JOURNAL_ICONS[t.type] ?? '📝'}</div>
                  <div>
                    <div className="font-semibold text-gray-900">{t.name}</div>
                    {t.description && (
                      <div className="text-sm text-gray-500 mt-0.5">{t.description}</div>
                    )}
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded font-mono">
                        {t.type}
                      </span>
                      <span className="text-xs text-gray-500">
                        {(t.fields ?? []).length} полей
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${t.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {t.isActive ? 'Активен' : 'Отключён'}
                  </span>
                  <button
                    onClick={e => { e.stopPropagation(); toggleMutation.mutate({ id: t.id, isActive: !t.isActive }) }}
                    className="text-xs text-gray-500 hover:text-gray-900 border border-gray-200 rounded px-2 py-1"
                  >
                    {t.isActive ? 'Отключить' : 'Включить'}
                  </button>
                </div>
              </div>

              {/* Field list (expanded) */}
              {selected?.id === t.id && (
                <div className="mt-6 border-t border-gray-100 pt-4">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                    Поля журнала
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(t.fields ?? [])
                      .sort((a: any, b: any) => a.order - b.order)
                      .map((field: any) => (
                        <div key={field.key} className="flex items-start gap-2 text-sm">
                          <span className="text-gray-400 font-mono text-xs mt-0.5 min-w-[60px]">
                            {FIELD_TYPE_ICON[field.type] ?? '•'} {field.type}
                          </span>
                          <span className="text-gray-700">
                            {field.label}
                            {field.required && <span className="text-red-500 ml-1">*</span>}
                            {field.unit && <span className="text-gray-400 ml-1">({field.unit})</span>}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  )
}

const FIELD_TYPE_ICON: Record<string, string> = {
  text: '✏️',
  number: '🔢',
  select: '📌',
  multiselect: '☑️',
  date: '📅',
  time: '⏰',
  boolean: '🔘',
  computed: '⚙️',
  textarea: '📄',
}
