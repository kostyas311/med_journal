import { create } from 'zustand'
import * as SecureStore from 'expo-secure-store'
import { api } from '../api/client'

interface User {
  id: string
  email: string
  name: string
  role: 'EMPLOYEE' | 'ADMIN'
  isActive: boolean
}

interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean

  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  restoreSession: () => Promise<boolean>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const response = await api.post<{ accessToken: string; refreshToken: string; user: User }>(
      '/auth/login',
      { email, password },
    )
    await SecureStore.setItemAsync('accessToken', response.accessToken)
    await SecureStore.setItemAsync('refreshToken', response.refreshToken)
    await SecureStore.setItemAsync('user', JSON.stringify(response.user))
    set({ user: response.user, isAuthenticated: true })
  },

  logout: async () => {
    const refreshToken = await SecureStore.getItemAsync('refreshToken')
    if (refreshToken) {
      try { await api.post('/auth/logout', { refreshToken }) } catch {}
    }
    await SecureStore.deleteItemAsync('accessToken')
    await SecureStore.deleteItemAsync('refreshToken')
    await SecureStore.deleteItemAsync('user')
    set({ user: null, isAuthenticated: false })
  },

  restoreSession: async () => {
    try {
      const userStr = await SecureStore.getItemAsync('user')
      const token = await SecureStore.getItemAsync('accessToken')
      if (userStr && token) {
        set({ user: JSON.parse(userStr), isAuthenticated: true, isLoading: false })
        return true
      }
    } catch {}
    set({ isLoading: false })
    return false
  },
}))
