import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { useEntry, useUpdateEntry } from '../../../../src/hooks/useData'
import { useAuthStore } from '../../../../src/store/authStore'
import { Colors, Spacing, Radius, Typography, STATUS_COLORS, JOURNAL_META } from '../../../../src/constants/theme'

export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuthStore()
  const { data: entry, isLoading, error } = useEntry(id)

  if (isLoading) return (
    <SafeAreaView style={styles.container}>
      <ActivityIndicator color={Colors.primary} style={{ flex: 1 }} />
    </SafeAreaView>
  )

  if (!entry || error) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.backText}>← Назад</Text></TouchableOpacity>
      </View>
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Запись не найдена</Text>
      </View>
    </SafeAreaView>
  )

  const meta = JOURNAL_META[entry.template?.type as keyof typeof JOURNAL_META]
  const statusStyle = STATUS_COLORS[entry.status as keyof typeof STATUS_COLORS]
  const canEdit = user?.role === 'ADMIN' || entry.performedById === user?.id
  const data: Record<string, any> = entry.data ?? {}
  const fields = entry.template?.fields ?? []
  const revisions = entry.revisions ?? []

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {meta?.icon ?? '📝'}  {entry.template?.name}
        </Text>
        {canEdit && !entry.isCancelled && (
          <TouchableOpacity
            onPress={() => router.push(`/journal/entry/${id}/edit`)}
            style={styles.editBtn}
          >
            <Text style={styles.editBtnText}>Изменить</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Meta info */}
        <View style={styles.metaCard}>
          <InfoRow icon="📍" label={entry.location?.name ?? '—'} />
          <InfoRow icon="📅" label={format(new Date(entry.createdAt), 'd MMMM yyyy, HH:mm', { locale: ru })} />
          <InfoRow icon="👤" label={entry.performedBy?.name ?? '—'} />
          <View style={[styles.statusBadgeLg, { backgroundColor: statusStyle?.bg }]}>
            <Text style={[styles.statusTextLg, { color: statusStyle?.text }]}>
              {statusStyle?.label ?? entry.status}
            </Text>
          </View>
          {entry.isCancelled && (
            <View style={[styles.statusBadgeLg, { backgroundColor: Colors.errorLight, marginTop: 4 }]}>
              <Text style={[styles.statusTextLg, { color: Colors.error }]}>Аннулирована</Text>
            </View>
          )}
        </View>

        {/* Data fields */}
        <View style={styles.dataCard}>
          <Text style={styles.sectionTitle}>Данные записи</Text>
          {(fields as any[]).map((field: any) => {
            const val = data[field.key]
            if (val === undefined || val === null || val === '') return null
            let displayVal = String(val)
            if (Array.isArray(val)) {
              const opts = (field.options ?? []) as any[]
              displayVal = val.map((v: string) => opts.find(o => o.value === v)?.label ?? v).join(', ')
            } else if (field.options) {
              const opt = (field.options as any[]).find(o => o.value === val)
              if (opt) displayVal = opt.label
            }
            return (
              <View key={field.key} style={styles.dataRow}>
                <Text style={styles.dataLabel}>{field.label}</Text>
                <Text style={styles.dataValue}>
                  {displayVal}{field.unit ? ` ${field.unit}` : ''}
                </Text>
              </View>
            )
          })}
        </View>

        {/* Revision history */}
        {revisions.length > 0 && (
          <View style={styles.revisionsCard}>
            <Text style={styles.sectionTitle}>История изменений</Text>
            {revisions.map((rev: any, idx: number) => (
              <View key={rev.id} style={styles.revisionItem}>
                <Text style={styles.revisionMeta}>
                  {rev.changedBy?.name}  ·  {format(new Date(rev.changedAt), 'd MMM HH:mm', { locale: ru })}
                </Text>
                {rev.reason && <Text style={styles.revisionReason}>"{rev.reason}"</Text>}
                {idx < revisions.length - 1 && <View style={styles.revisionDivider} />}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function InfoRow({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <Text style={styles.infoLabel}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn: { minWidth: 60 },
  backText: { ...Typography.body, color: Colors.primary, fontWeight: '600' },
  headerTitle: { ...Typography.bodyMedium, color: Colors.textPrimary, flex: 1, textAlign: 'center', fontWeight: '700' },
  editBtn: { backgroundColor: Colors.primaryLight, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  editBtnText: { ...Typography.caption, color: Colors.primary, fontWeight: '700' },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xxl },
  metaCard: {
    backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border, gap: Spacing.sm,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  infoIcon: { fontSize: 18, width: 28 },
  infoLabel: { ...Typography.body, color: Colors.textPrimary },
  statusBadgeLg: {
    alignSelf: 'flex-start', borderRadius: Radius.full,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  statusTextLg: { ...Typography.caption, fontWeight: '600' },
  dataCard: {
    backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  sectionTitle: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '700', marginBottom: Spacing.md },
  dataRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border + '80',
  },
  dataLabel: { ...Typography.caption, color: Colors.textSecondary, flex: 1, marginRight: Spacing.sm },
  dataValue: { ...Typography.body, color: Colors.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  revisionsCard: {
    backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  revisionItem: { marginBottom: Spacing.sm },
  revisionMeta: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  revisionReason: { ...Typography.caption, color: Colors.textPrimary, fontStyle: 'italic', marginTop: 2 },
  revisionDivider: { height: 1, backgroundColor: Colors.border, marginTop: Spacing.sm },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { ...Typography.h3, color: Colors.textSecondary },
})
