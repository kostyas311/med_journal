import { View, Text, StyleSheet, TouchableOpacity, FlatList, SafeAreaView, ActivityIndicator } from 'react-native'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { useSyncStore } from '../../src/store/syncStore'
import { Colors, Spacing, Radius, Typography, STATUS_COLORS } from '../../src/constants/theme'
import { useEffect, useState } from 'react'
import { db } from '../../src/db/database'

export default function SyncScreen() {
  const { isOnline, isSyncing, pendingCount, errorCount, conflictCount, lastSyncedAt, sync, retryEntry } = useSyncStore()
  const [errorEntries, setErrorEntries] = useState<any[]>([])
  const [conflictEntries, setConflictEntries] = useState<any[]>([])

  useEffect(() => {
    loadProblemEntries()
  }, [errorCount, conflictCount])

  async function loadProblemEntries() {
    const [errors, conflicts] = await Promise.all([
      db.getByStatus('SYNC_ERROR'),
      db.getByStatus('CONFLICT'),
    ])
    setErrorEntries(errors)
    setConflictEntries(conflicts)
  }

  const totalOk = pendingCount === 0 && errorCount === 0 && conflictCount === 0

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Синхронизация</Text>
      </View>

      {/* Status card */}
      <View style={styles.statusCard}>
        <View style={styles.statusRow}>
          <View style={[styles.onlineDot, { backgroundColor: isOnline ? Colors.success : Colors.error }]} />
          <Text style={styles.statusText}>{isOnline ? 'Подключение есть' : 'Нет подключения'}</Text>
          {isSyncing && <ActivityIndicator color={Colors.primary} size="small" style={{ marginLeft: 8 }} />}
        </View>

        {lastSyncedAt && (
          <Text style={styles.lastSync}>
            Синхронизировано: {format(lastSyncedAt, 'HH:mm, d MMM', { locale: ru })}
          </Text>
        )}

        <View style={styles.countsRow}>
          <CountBadge label="В очереди" count={pendingCount} color={Colors.queued} bg={Colors.queuedLight} />
          <CountBadge label="Ошибок" count={errorCount} color={Colors.error} bg={Colors.errorLight} />
          <CountBadge label="Конфликтов" count={conflictCount} color={Colors.conflict} bg={Colors.conflictLight} />
          <CountBadge
            label="Синхронизировано"
            count={totalOk ? '✓' : '—'}
            color={Colors.success}
            bg={Colors.successLight}
          />
        </View>
      </View>

      {/* Sync button */}
      <TouchableOpacity
        style={[styles.syncBtn, (isSyncing || !isOnline) && styles.syncBtnDisabled]}
        onPress={sync}
        disabled={isSyncing || !isOnline}
        activeOpacity={0.8}
      >
        {isSyncing
          ? <ActivityIndicator color={Colors.white} />
          : <Text style={styles.syncBtnText}>🔄  Синхронизировать всё</Text>
        }
      </TouchableOpacity>

      {/* Error entries */}
      {errorEntries.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚠️  Ошибки ({errorEntries.length})</Text>
          <FlatList
            data={errorEntries}
            scrollEnabled={false}
            keyExtractor={e => e.localId}
            renderItem={({ item: e }) => (
              <View style={styles.problemCard}>
                <Text style={styles.problemDate}>
                  {format(new Date(e.createdAt), 'd MMM HH:mm', { locale: ru })}
                </Text>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => retryEntry(e.localId)}
                >
                  <Text style={styles.retryBtnText}>Повторить</Text>
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      )}

      {/* Conflict entries */}
      {conflictEntries.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚡  Конфликты ({conflictEntries.length})</Text>
          <Text style={styles.conflictHint}>
            Запись была изменена на другом устройстве. Обратитесь к администратору.
          </Text>
          {conflictEntries.map(e => (
            <View key={e.localId} style={[styles.problemCard, { borderLeftColor: Colors.conflict }]}>
              <Text style={styles.problemDate}>
                {format(new Date(e.createdAt), 'd MMM HH:mm', { locale: ru })}
              </Text>
            </View>
          ))}
        </View>
      )}

      {totalOk && isOnline && (
        <View style={styles.allGood}>
          <Text style={styles.allGoodIcon}>✅</Text>
          <Text style={styles.allGoodText}>Все записи синхронизированы</Text>
        </View>
      )}
    </SafeAreaView>
  )
}

function CountBadge({ label, count, color, bg }: { label: string; count: any; color: string; bg: string }) {
  return (
    <View style={[styles.countBadge, { backgroundColor: bg }]}>
      <Text style={[styles.countNum, { color }]}>{count}</Text>
      <Text style={[styles.countLabel, { color }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.md },
  title: { ...Typography.h2, color: Colors.textPrimary },
  statusCard: {
    marginHorizontal: Spacing.lg, backgroundColor: Colors.white,
    borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xs },
  onlineDot: { width: 10, height: 10, borderRadius: 5, marginRight: Spacing.sm },
  statusText: { ...Typography.bodyMedium, color: Colors.textPrimary, flex: 1 },
  lastSync: { ...Typography.caption, color: Colors.textSecondary, marginBottom: Spacing.md },
  countsRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  countBadge: { flex: 1, minWidth: 70, borderRadius: Radius.sm, padding: Spacing.sm, alignItems: 'center' },
  countNum: { fontSize: 18, fontWeight: '800' },
  countLabel: { fontSize: 10, fontWeight: '500', textAlign: 'center', marginTop: 2 },
  syncBtn: {
    marginHorizontal: Spacing.lg, backgroundColor: Colors.primary,
    borderRadius: Radius.md, height: 52, justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  syncBtnDisabled: { opacity: 0.5 },
  syncBtnText: { ...Typography.bodyMedium, color: Colors.white, fontWeight: '700' },
  section: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.lg },
  sectionTitle: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '700', marginBottom: Spacing.sm },
  conflictHint: { ...Typography.caption, color: Colors.textSecondary, marginBottom: Spacing.sm },
  problemCard: {
    backgroundColor: Colors.white, borderRadius: Radius.sm, padding: Spacing.md,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 4, borderLeftColor: Colors.error,
    marginBottom: Spacing.sm,
  },
  problemDate: { ...Typography.caption, color: Colors.textSecondary },
  retryBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md, paddingVertical: 6,
  },
  retryBtnText: { ...Typography.caption, color: Colors.white, fontWeight: '600' },
  allGood: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  allGoodIcon: { fontSize: 52, marginBottom: Spacing.md },
  allGoodText: { ...Typography.h3, color: Colors.success },
})
