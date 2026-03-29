import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'

const BASE_URL = (Constants.expoConfig?.extra?.apiUrl as string) ?? 'http://localhost:3000/api/v1'

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT'

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: any,
  ) {
    super(message)
  }
}

async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync('accessToken')
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await SecureStore.getItemAsync('refreshToken')
  if (!refreshToken) return null

  const response = await fetch(`${BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })

  if (!response.ok) {
    await SecureStore.deleteItemAsync('accessToken')
    await SecureStore.deleteItemAsync('refreshToken')
    return null
  }

  const data = await response.json()
  await SecureStore.setItemAsync('accessToken', data.accessToken)
  await SecureStore.setItemAsync('refreshToken', data.refreshToken)
  return data.accessToken
}

async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
  retried = false,
): Promise<T> {
  let token = await getAccessToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  // Auto-refresh on 401
  if (response.status === 401 && !retried) {
    token = await refreshAccessToken()
    if (token) return request<T>(method, path, body, true)
    throw new ApiError(401, 'Сессия истекла. Войдите снова.')
  }

  if (response.status === 204) return undefined as T

  const json = await response.json()
  if (!response.ok) {
    throw new ApiError(response.status, json?.message ?? 'Ошибка сервера', json)
  }

  return json as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}

export { ApiError, BASE_URL }
