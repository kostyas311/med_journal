import { useEffect, useRef } from 'react'
import NetInfo from '@react-native-community/netinfo'
import { useSyncStore } from '../store/syncStore'
import { useAuthStore } from '../store/authStore'

export function useSyncEngine() {
  const { isAuthenticated } = useAuthStore()
  const { sync, setOnline, refreshCounts } = useSyncStore()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!isAuthenticated) return

    refreshCounts()

    // Network listener
    const unsubscribe = NetInfo.addEventListener(state => {
      setOnline(state.isConnected ?? false)
    })

    // Sync every 5 minutes when app is active
    intervalRef.current = setInterval(() => {
      sync()
    }, 5 * 60 * 1000)

    // Initial sync
    sync()

    return () => {
      unsubscribe()
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isAuthenticated])
}
