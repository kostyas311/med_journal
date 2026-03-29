import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native'
import { router } from 'expo-router'
import { useTemplates } from '../../src/hooks/useData'
import { Colors, Spacing, Radius, Typography, JOURNAL_META } from '../../src/constants/theme'

export default function JournalSelectScreen() {
  const { data: templates, isLoading } = useTemplates()

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Выберите журнал</Text>
        <View style={{ width: 60 }} />
      </View>

      {isLoading ? (
        <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={templates ?? []}
          keyExtractor={t => t.id}
          contentContainerStyle={styles.list}
          renderItem={({ item: template }) => {
            const meta = JOURNAL_META[template.type as keyof typeof JOURNAL_META]
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => router.push(`/journal/${template.id}/new`)}
                activeOpacity={0.8}
              >
                <View style={[styles.iconBox, { backgroundColor: (meta?.color ?? '#6B7280') + '20' }]}>
                  <Text style={styles.iconEmoji}>{meta?.icon ?? '📝'}</Text>
                </View>
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{template.name}</Text>
                  {template.description && (
                    <Text style={styles.cardDesc} numberOfLines={1}>{template.description}</Text>
                  )}
                </View>
                <Text style={styles.arrow}>›</Text>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn: { padding: 4, minWidth: 60 },
  backText: { ...Typography.body, color: Colors.primary, fontWeight: '600' },
  title: { ...Typography.h3, color: Colors.textPrimary },
  list: { padding: Spacing.md, gap: Spacing.sm },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  iconBox: { width: 52, height: 52, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center' },
  iconEmoji: { fontSize: 26 },
  cardContent: { flex: 1 },
  cardTitle: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '600' },
  cardDesc: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  arrow: { fontSize: 24, color: Colors.textMuted },
})
