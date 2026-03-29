import { useState } from 'react'
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator, Alert, TextInput } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useEntry, useUpdateEntry } from '../../../../src/hooks/useData'
import { useAuthStore } from '../../../../src/store/authStore'
import DynamicForm from '../../../../src/components/DynamicForm'
import { Colors, Spacing, Radius, Typography, JOURNAL_META } from '../../../../src/constants/theme'

export default function EditEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuthStore()
  const { data: entry, isLoading } = useEntry(id)
  const updateMutation = useUpdateEntry(id)
  const [reason, setReason] = useState('')
  const [showReasonInput, setShowReasonInput] = useState(false)
  const [pendingData, setPendingData] = useState<Record<string, any> | null>(null)

  if (isLoading || !entry) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator color={Colors.primary} style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const canEdit = user?.role === 'ADMIN' || entry.performedById === user?.id
  if (!canEdit) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Назад</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          <Text style={styles.errorTitle}>Нет доступа</Text>
          <Text style={styles.errorDesc}>Вы не можете редактировать эту запись</Text>
        </View>
      </SafeAreaView>
    )
  }

  const meta = JOURNAL_META[entry.template?.type as keyof typeof JOURNAL_META]
  const fields = entry.template?.fields ?? []
  const existingData: Record<string, any> = entry.data ?? {}

  const handleSubmit = (data: Record<string, any>) => {
    setPendingData(data)
    setShowReasonInput(true)
  }

  const confirmSave = async () => {
    if (!pendingData) return
    try {
      await updateMutation.mutateAsync({ id, data: pendingData, reason: reason.trim() || undefined })
      Alert.alert('Готово', 'Запись обновлена', [{ text: 'OK', onPress: () => router.back() }])
    } catch (e: any) {
      Alert.alert('Ошибка', e.message ?? 'Не удалось сохранить изменения')
    }
    setShowReasonInput(false)
    setPendingData(null)
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Назад</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerIcon}>{meta?.icon ?? '📝'}</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>Редактирование</Text>
        </View>
        <View style={{ width: 60 }} />
      </View>

      {/* Edit notice */}
      <View style={styles.editNotice}>
        <Text style={styles.editNoticeText}>
          ✏️  Изменение записи. Все правки фиксируются в истории.
        </Text>
      </View>

      {/* Form with existing values */}
      <DynamicForm
        fields={fields as any[]}
        defaultValues={existingData}
        onSubmit={handleSubmit}
        isSubmitting={updateMutation.isPending}
        submitLabel="Сохранить изменения"
      />

      {/* Reason modal */}
      {showReasonInput && (
        <View style={styles.overlay}>
          <View style={styles.reasonSheet}>
            <Text style={styles.reasonTitle}>Причина изменения</Text>
            <Text style={styles.reasonDesc}>Необязательно, но поможет при аудите</Text>
            <TextInput
              style={styles.reasonInput}
              placeholder="Например: исправлена ошибка ввода"
              placeholderTextColor={Colors.textMuted}
              value={reason}
              onChangeText={setReason}
              multiline
              numberOfLines={3}
              autoFocus
            />
            <View style={styles.reasonActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => { setShowReasonInput(false); setPendingData(null) }}
              >
                <Text style={styles.cancelText}>Отмена</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, updateMutation.isPending && styles.saveBtnDisabled]}
                onPress={confirmSave}
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending
                  ? <ActivityIndicator color={Colors.white} size="small" />
                  : <Text style={styles.saveText}>Сохранить</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
  backBtn: { minWidth: 60 },
  backText: { ...Typography.body, color: Colors.primary, fontWeight: '600' },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  headerIcon: { fontSize: 20 },
  headerTitle: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '700' },
  editNotice: {
    backgroundColor: Colors.warningLight, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: Colors.warning + '40',
  },
  editNoticeText: { ...Typography.caption, color: Colors.warning, fontWeight: '600' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
  errorTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  errorDesc: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end',
  },
  reasonSheet: {
    backgroundColor: Colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: Spacing.xl,
  },
  reasonTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: 4 },
  reasonDesc: { ...Typography.caption, color: Colors.textSecondary, marginBottom: Spacing.md },
  reasonInput: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.sm,
    padding: Spacing.md, ...Typography.body, color: Colors.textPrimary,
    textAlignVertical: 'top', minHeight: 80, backgroundColor: Colors.surface,
  },
  reasonActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  cancelBtn: {
    flex: 1, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.md, padding: Spacing.md, alignItems: 'center',
  },
  cancelText: { ...Typography.body, color: Colors.textSecondary },
  saveBtn: {
    flex: 2, backgroundColor: Colors.primary,
    borderRadius: Radius.md, padding: Spacing.md, alignItems: 'center',
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveText: { ...Typography.bodyMedium, color: Colors.white, fontWeight: '700' },
})
