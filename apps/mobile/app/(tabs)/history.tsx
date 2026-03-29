import { useState } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  SafeAreaView, TextInput, ActivityIndicator,
} from 'react-native'
import { router } from 'expo-router'
import { format, startOfDay, endOfDay, subDays, startOfMonth, endOfMonth } from 'date-fns'
import { ru } from 'date-fns/locale'
import { useEntries, useTemplates, useLocations } from '../../src/hooks/useData'
import { Colors, Spacing, Radius, Typography, STATUS_COLORS, JOURNAL_META } from '../../src/constants/theme'

type PeriodKey = 'today' | 'week' | 'month' | 'all'

const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: 'today', label: 'Сегодня' },
  { key: 'week', label: 'Неделя' },
  { key: 'month', label: 'Месяц' },
  { key: 'all', label: 'Всё время' },
]

function getPeriodDates(key: PeriodKey) {
  const now = new Date()
  if (key === 'today') return { from: startOfDay(now).toISOString(), to: endOfDay(now).toISOString() }
  if (key === 'week') return { from: subDays(now, 7).toISOString(), to: now.toISOString() }
  if (key === 'month') return { from: startOfMonth(now).toISOString(), to: endOfMonth(now).toISOString() }
  return {}
}

export default function HistoryScreen() {
  const [period, setPeriod] = useState<PeriodKey>('week')
  const [selectedTemplate, setSelectedTemplate] = useState<string | undefined>()
  const [selectedLocation, setSelectedLocation] = useState<string | undefined>()
  const [page, setPage] = useState(1)

  const { data: templates } = useTemplates()
  const { data: locations } = useLocations()
  const { data: entriesPage, isLoading, isFetching } = useEntries({
    ...getPeriodDates(period),
    templateId: selectedTemplate,
    locationId: selectedLocation,
    page,
  })

  const entries = entriesPage?.data ?? []
  const totalPages = entriesPage?.totalPages ?? 1

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>История</Text>
        {isFetching && !isLoading && <ActivityIndicator color={Colors.primary} size="small" />}
      </View>

      {/* Period filter */}
      <View style={styles.periodRow}>
        {PERIOD_OPTIONS.map(opt => (
          <TouchableOpacity
            key={opt.key}
            style={[styles.periodChip, period === opt.key && styles.periodChipActive]}
            onPress={() => { setPeriod(opt.key); setPage(1) }}
          >
            <Text style={[styles.periodChipText, period === opt.key && styles.periodChipTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Journal filter */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, selectedTemplate && styles.filterChipActive]}
          onPress={() => setSelectedTemplate(undefined)}
        >
          <Text style={[styles.filterText, selectedTemplate && styles.filterTextActive]}>
            {selectedTemplate
              ? (templates?.find(t => t.id === selectedTemplate)?.name ?? 'Журнал')
              : 'Все журналы'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Template quick-select */}
      {templates && templates.length > 0 && (
        <View style={styles.templateRow}>
          <FlatList
            data={templates}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: Spacing.sm }}
            keyExtractor={t => t.id}
            renderItem={({ item: t }) => {
              const meta = JOURNAL_META[t.type as keyof typeof JOURNAL_META]
              return (
                <TouchableOpacity
                  style={[styles.templateChip, selectedTemplate === t.id && styles.templateChipActive]}
                  onPress={() => { setSelectedTemplate(selectedTemplate === t.id ? undefined : t.id); setPage(1) }}
                >
                  <Text>{meta?.icon ?? '📝'}</Text>
                  <Text style={[styles.templateChipText, selectedTemplate === t.id && styles.templateChipTextActive]}>
                    {t.name}
                  </Text>
                </TouchableOpacity>
              )
            }}
          />
        </View>
      )}

      {/* Results count */}
      <View style={styles.resultsRow}>
        <Text style={styles.resultsText}>
          {entriesPage ? `${entriesPage.total} записей` : ''}
        </Text>
        {(selectedTemplate || selectedLocation || period !== 'all') && (
          <TouchableOpacity onPress={() => {
            setSelectedTemplate(undefined)
            setSelectedLocation(undefined)
            setPeriod('week')
            setPage(1)
          }}>
            <Text style={styles.clearText}>Сбросить</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Entries list */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyTitle}>Нет записей</Text>
          <Text style={styles.emptyText}>Попробуйте изменить фильтры</Text>
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={e => e.id}
          contentContainerStyle={{ padding: Spacing.md, gap: Spacing.sm }}
          renderItem={({ item: entry }) => <EntryCard entry={entry} templates={templates} />}
          onEndReached={() => { if (page < totalPages) setPage(p => p + 1) }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={page < totalPages ? <ActivityIndicator color={Colors.primary} style={{ padding: 16 }} /> : null}
        />
      )}
    </SafeAreaView>
  )
}

function EntryCard({ entry, templates }: { entry: any; templates: any[] | undefined }) {
  const t = templates?.find(t => t.id === entry.templateId)
  const meta = t ? JOURNAL_META[t.type as keyof typeof JOURNAL_META] : null
  const statusStyle = STATUS_COLORS[entry.status as keyof typeof STATUS_COLORS]
  const dateStr = format(new Date(entry.createdAt), 'd MMM, HH:mm', { locale: ru })

  return (
    <TouchableOpacity
      style={styles.entryCard}
      onPress={() => router.push(`/journal/entry/${entry.id}`)}
      activeOpacity={0.8}
    >
      <View style={[styles.entryIcon, { backgroundColor: (meta?.color ?? '#6B7280') + '20' }]}>
        <Text style={styles.entryIconEmoji}>{meta?.icon ?? '📝'}</Text>
      </View>
      <View style={styles.entryContent}>
        <Text style={styles.entryTitle} numberOfLines={1}>{entry.template?.name ?? 'Запись'}</Text>
        <Text style={styles.entryMeta} numberOfLines={1}>
          {entry.location?.name ?? '—'}  ·  {entry.performedBy?.name?.split(' ')[0] ?? ''}
        </Text>
        <Text style={styles.entryDate}>{dateStr}</Text>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: statusStyle?.bg }]}>
        <Text style={[styles.statusText, { color: statusStyle?.text }]}>
          {entry.status === 'SYNCED' ? '✓' : entry.status === 'QUEUED' ? '⏳' : entry.status === 'SYNC_ERROR' ? '❌' : '⚠️'}
        </Text>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.sm,
  },
  title: { ...Typography.h2, color: Colors.textPrimary },
  periodRow: {
    flexDirection: 'row', paddingHorizontal: Spacing.md, gap: Spacing.sm, marginBottom: Spacing.sm,
  },
  periodChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full,
    backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border,
  },
  periodChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  periodChipText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  periodChipTextActive: { color: Colors.white },
  filterRow: { paddingHorizontal: Spacing.md, marginBottom: 4 },
  filterChip: {
    alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: Radius.full, backgroundColor: Colors.white,
    borderWidth: 1, borderColor: Colors.border,
  },
  filterChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  filterText: { ...Typography.caption, color: Colors.textSecondary },
  filterTextActive: { color: Colors.primary, fontWeight: '600' },
  templateRow: { marginBottom: Spacing.sm, height: 44 },
  templateChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.full,
    backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border,
  },
  templateChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  templateChipText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '500' },
  templateChipTextActive: { color: Colors.white },
  resultsRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xs,
  },
  resultsText: { ...Typography.caption, color: Colors.textMuted },
  clearText: { ...Typography.caption, color: Colors.primary, fontWeight: '600' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 80 },
  emptyIcon: { fontSize: 44, marginBottom: Spacing.md },
  emptyTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptyText: { ...Typography.body, color: Colors.textSecondary },
  entryCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white,
    borderRadius: Radius.md, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border, gap: Spacing.md,
  },
  entryIcon: { width: 44, height: 44, borderRadius: Radius.sm, justifyContent: 'center', alignItems: 'center' },
  entryIconEmoji: { fontSize: 22 },
  entryContent: { flex: 1 },
  entryTitle: { ...Typography.bodyMedium, color: Colors.textPrimary },
  entryMeta: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  entryDate: { ...Typography.small, color: Colors.textMuted, marginTop: 2 },
  statusBadge: { width: 32, height: 32, borderRadius: Radius.full, justifyContent: 'center', alignItems: 'center' },
  statusText: { fontSize: 14 },
})
