import { Tabs, Redirect } from 'expo-router'
import { View, Text, StyleSheet } from 'react-native'
import { useAuthStore } from '../../src/store/authStore'
import { useSyncStore } from '../../src/store/syncStore'
import { Colors } from '../../src/constants/theme'

function TabIcon({ label, icon, focused }: { label: string; icon: string; focused: boolean }) {
  return (
    <View style={[styles.tabIcon, focused && styles.tabIconFocused]}>
      <Text style={styles.tabEmoji}>{icon}</Text>
      <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>{label}</Text>
    </View>
  )
}

function SyncTabIcon({ focused }: { focused: boolean }) {
  const { pendingCount, errorCount, conflictCount } = useSyncStore()
  const badgeCount = pendingCount + errorCount + conflictCount

  return (
    <View style={[styles.tabIcon, focused && styles.tabIconFocused]}>
      <View>
        <Text style={styles.tabEmoji}>🔄</Text>
        {badgeCount > 0 && (
          <View style={[styles.badge, errorCount > 0 && styles.badgeError]}>
            <Text style={styles.badgeText}>{badgeCount > 9 ? '9+' : badgeCount}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>Синхронизация</Text>
    </View>
  )
}

export default function TabsLayout() {
  const { isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Главная" icon="🏠" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="История" icon="📋" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="sync"
        options={{
          tabBarIcon: ({ focused }) => <SyncTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Профиль" icon="👤" focused={focused} />,
        }}
      />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    height: 72,
    paddingBottom: 8,
    paddingTop: 8,
    backgroundColor: Colors.white,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  tabIcon: { alignItems: 'center', justifyContent: 'center', gap: 2, flex: 1 },
  tabIconFocused: {},
  tabEmoji: { fontSize: 22 },
  tabLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: '500', marginTop: 2 },
  tabLabelFocused: { color: Colors.primary, fontWeight: '700' },
  badge: {
    position: 'absolute', top: -4, right: -8,
    backgroundColor: Colors.queued,
    borderRadius: 10, minWidth: 18, height: 18,
    justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeError: { backgroundColor: Colors.error },
  badgeText: { color: Colors.white, fontSize: 10, fontWeight: '700' },
})
