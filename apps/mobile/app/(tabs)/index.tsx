import { View, Text, StyleSheet, TouchableOpacity, FlatList, SafeAreaView } from 'react-native'
import { router } from 'expo-router'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { useAuthStore } from '../../src/store/authStore'
import { useSyncStore } from '../../src/store/syncStore'
import { useEntries, useTemplates } from '../../src/hooks/useData'
import { Colors, Spacing, Radius, Typography, STATUS_COLORS, JOURNAL_META } from '../../src/constants/theme'

export default function HomeScreen() {
  const { user } = useAuthStore()
  const { pendingCount, errorCount, conflictCount } = useSyncStore()
  const { data: templates } = useTemplates()
  const { data: entriesPage } = useEntries({ page: 1 })

  const unsynced = pendingCount + errorCount + conflictCount
  const recentEntries = entriesPage?.data?.slice(0, 4) ?? []

  const getTemplateName = (templateId: string) => {
    const t = templates?.find(t => t.id === templateId)
    return t ? t.name : ''
  }

  const getJournalMeta = (templateType?: string) =>
    templateType ? JOURNAL_META[templateType as keyof typeof JOURNAL_META] : null

  return (
    <SafeAreaView style={styles.container}>
      {/* Offline/sync banner */}
      {unsynced > 0 && (
        <TouchableOpacity style={styles.syncBanner} onPress={() => router.push('/(tabs)/sync')} activeOpacity={0.85}>
          <Text style={styles.syncBannerText}>
            {errorCount > 0
              ? `❌ ${errorCount} ошибок синхронизации`
              : `⏳ ${unsynced} запис${unsynced === 1 ? 'ь' : 'и'} не синхронизировано`}
          </Text>
          <Text style={styles.syncBannerArrow}>→</Text>
        </TouchableOpacity>
      )}

      <View style={styles.header}>
        <Text style={styles.greeting}>
          {format(new Date(), 'EEEE, d MMMM', { locale: ru })}
        </Text>
        <Text style={styles.name}>{user?.name?.split(' ')[0] ?? 'Пользователь'}</Text>
      </View>

      {/* Main CTA */}
      <TouchableOpacity
        style={styles.createBtn}
        onPress={() => router.push('/journal/select')}
        activeOpacity={0.85}
      >
        <Text style={styles.createBtnIcon}>＋</Text>
        <Text style={styles.createBtnText}>Создать запись</Text>
      </TouchableOpacity>

      {/* Recent entries */}
      {recentEntries.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Последние записи</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
              <Text style={styles.sectionLink}>Все →</Text>
            </TouchableOpacity>
          </View>

          {recentEntries.map((entry: any) => {
            const meta = getJournalMeta(entry.template?.type)
            const statusStyle = STATUS_COLORS[entry.status as keyof typeof STATUS_COLORS]
            const dateStr = format(new Date(entry.createdAt), 'HH:mm', { locale: ru })

            return (
              <TouchableOpacity
                key={entry.id}
                style={styles.entryCard}
                onPress={() => router.push(`/journal/entry/${entry.id}`)}
                activeOpacity={0.8}
              >
                <View style={[styles.entryIcon, { backgroundColor: meta?.color + '20' ?? '#F1F5F9' }]}>
                  <Text style={styles.entryIconEmoji}>{meta?.icon ?? '📝'}</Text>
                </View>
                <View style={styles.entryContent}>
                  <Text style={styles.entryTitle} numberOfLines={1}>{entry.template?.name ?? 'Запись'}</Text>
                  <Text style={styles.entryMeta} numberOfLines={1}>
                    {entry.location?.name}  ·  {dateStr}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusStyle?.bg }]}>
                  <Text style={[styles.statusText, { color: statusStyle?.text }]}>
                    {entry.status === 'SYNCED' ? '✓' : entry.status === 'QUEUED' ? '⏳' : '❌'}
                  </Text>
                </View>
              </TouchableOpacity>
            )
          })}
        </View>
      )}

      {recentEntries.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>Записей пока нет</Text>
          <Text style={styles.emptyText}>Создайте первую запись в журнале</Text>
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  syncBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.warningLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  syncBannerText: { ...Typography.caption, color: Colors.warning, fontWeight: '600' },
  syncBannerArrow: { color: Colors.warning, fontWeight: '700' },
  header: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.md },
  greeting: { ...Typography.caption, color: Colors.textSecondary, textTransform: 'capitalize' },
  name: { ...Typography.h2, color: Colors.textPrimary, marginTop: 2 },
  createBtn: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  createBtnIcon: { fontSize: 26, color: Colors.white, fontWeight: '300' },
  createBtnText: { ...Typography.h3, color: Colors.white, fontWeight: '700' },
  section: { marginTop: Spacing.xl, paddingHorizontal: Spacing.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  sectionTitle: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '700' },
  sectionLink: { ...Typography.caption, color: Colors.primary, fontWeight: '600' },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  entryIcon: { width: 44, height: 44, borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center' },
  entryIconEmoji: { fontSize: 22 },
  entryContent: { flex: 1 },
  entryTitle: { ...Typography.bodyMedium, color: Colors.textPrimary },
  entryMeta: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  statusBadge: { width: 32, height: 32, borderRadius: Radius.full, justifyContent: 'center', alignItems: 'center' },
  statusText: { fontSize: 14 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 80 },
  emptyIcon: { fontSize: 52, marginBottom: Spacing.md },
  emptyTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptyText: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
})
