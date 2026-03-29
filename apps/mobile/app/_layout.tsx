import { useEffect } from 'react'
import { Stack, Redirect } from 'expo-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from '../src/store/authStore'
import { useSyncEngine } from '../src/hooks/useSync'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { StatusBar } from 'expo-status-bar'
import { initDatabase } from '../src/db/database'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
    mutations: { retry: 0 },
  },
})

function RootLayoutInner() {
  const { restoreSession, isAuthenticated } = useAuthStore()
  useSyncEngine()

  useEffect(() => {
    initDatabase().catch(e => console.warn('DB init failed:', e))
    restoreSession()
  }, [])

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="journal" />
      <Stack.Screen name="index" />
    </Stack>
  )
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="auto" />
        <RootLayoutInner />
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
