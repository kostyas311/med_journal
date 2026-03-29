import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Alert } from 'react-native'
import { router } from 'expo-router'
import { useAuthStore } from '../../src/store/authStore'
import { Colors, Spacing, Radius, Typography } from '../../src/constants/theme'
import Constants from 'expo-constants'

export default function ProfileScreen() {
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    Alert.alert(
      'Выход из аккаунта',
      'Вы уверены? Несинхронизированные записи останутся на устройстве.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Выйти',
          style: 'destructive',
          onPress: async () => {
            await logout()
            router.replace('/(auth)/login')
          },
        },
      ]
    )
  }

  const getRoleLabel = (role?: string) => {
    if (role === 'ADMIN') return 'Администратор'
    return 'Сотрудник'
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Профиль</Text>
      </View>

      {/* User card */}
      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0) ?? '?'}</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{getRoleLabel(user?.role)}</Text>
          </View>
        </View>
      </View>

      {/* Menu items */}
      <View style={styles.menu}>
        <MenuItem icon="🔄" label="Синхронизация" onPress={() => router.push('/(tabs)/sync')} />
        <MenuItem icon="📋" label="История записей" onPress={() => router.push('/(tabs)/history')} />
      </View>

      {/* App info */}
      <View style={styles.footer}>
        <Text style={styles.appVersion}>
          МедЖурнал v{Constants.expoConfig?.version ?? '1.0.0'}
        </Text>
        <Text style={styles.appBuild}>Электронные журналы учёта</Text>
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Text style={styles.logoutText}>🚪  Выйти из аккаунта</Text>
      </TouchableOpacity>
    </SafeAreaView>
  )
}

function MenuItem({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.menuIcon}>{icon}</Text>
      <Text style={styles.menuLabel}>{label}</Text>
      <Text style={styles.menuArrow}>›</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.lg },
  title: { ...Typography.h2, color: Colors.textPrimary },
  userCard: {
    marginHorizontal: Spacing.lg, backgroundColor: Colors.white,
    borderRadius: Radius.lg, padding: Spacing.lg,
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 24, color: Colors.white, fontWeight: '700' },
  userInfo: { flex: 1 },
  userName: { ...Typography.h3, color: Colors.textPrimary },
  userEmail: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  roleBadge: {
    alignSelf: 'flex-start', backgroundColor: Colors.primaryLight,
    borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3, marginTop: 6,
  },
  roleText: { ...Typography.small, color: Colors.primary, fontWeight: '600' },
  menu: {
    marginHorizontal: Spacing.lg, backgroundColor: Colors.white,
    borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border,
    overflow: 'hidden', marginBottom: Spacing.lg,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', padding: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border, gap: Spacing.md,
  },
  menuIcon: { fontSize: 20, width: 28, textAlign: 'center' },
  menuLabel: { ...Typography.body, color: Colors.textPrimary, flex: 1 },
  menuArrow: { fontSize: 22, color: Colors.textMuted },
  footer: { alignItems: 'center', marginVertical: Spacing.lg },
  appVersion: { ...Typography.caption, color: Colors.textMuted, fontWeight: '600' },
  appBuild: { ...Typography.small, color: Colors.textMuted, marginTop: 2 },
  logoutBtn: {
    marginHorizontal: Spacing.lg, marginBottom: Spacing.xl,
    backgroundColor: Colors.errorLight, borderRadius: Radius.md,
    padding: Spacing.md, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.error + '40',
  },
  logoutText: { ...Typography.bodyMedium, color: Colors.error, fontWeight: '600' },
})
