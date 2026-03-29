'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

const NAV = [
  { href: '/dashboard', label: '📊 Дашборд' },
  { href: '/entries', label: '📋 Записи' },
  { href: '/users', label: '👥 Пользователи' },
  { href: '/locations', label: '🏥 Помещения' },
  { href: '/templates', label: '📝 Шаблоны' },
  { href: '/exports', label: '📁 Экспорт' },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    const userData = localStorage.getItem('user')
    if (!token || !userData) { router.replace('/login'); return }
    setUser(JSON.parse(userData))
  }, [])

  const logout = () => {
    localStorage.clear()
    router.replace('/login')
  }

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col">
        <div className="p-6 border-b border-gray-700">
          <span className="text-xl font-bold">МедЖурнал</span>
          <div className="text-xs text-gray-400 mt-1">Администрирование</div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {NAV.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center px-4 py-3 rounded-lg text-sm font-medium transition
                ${pathname.startsWith(item.href)
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800'}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-700">
          <div className="text-sm text-gray-300 mb-1 truncate">{user?.name}</div>
          <div className="text-xs text-gray-500 mb-3 truncate">{user?.email}</div>
          <button onClick={logout} className="w-full text-sm text-red-400 hover:text-red-300 text-left">
            Выйти →
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto bg-slate-50">
        {children}
      </main>
    </div>
  )
}
