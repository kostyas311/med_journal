import { useState } from 'react'
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { randomUUID } from 'expo-crypto'
import { format } from 'date-fns'
import { useTemplates, useLocations, useEquipment } from '../../../src/hooks/useData'
import { useAuthStore } from '../../../src/store/authStore'
import { useSyncStore } from '../../../src/store/syncStore'
import { db } from '../../../src/db/database'
import { api } from '../../../src/api/client'
import DynamicForm from '../../../src/components/DynamicForm'
import { Colors, Spacing, Radius, Typography, JOURNAL_META } from '../../../src/constants/theme'

export default function NewEntryScreen() {
  const { templateId } = useLocalSearchParams<{ templateId: string }>()
  const { user } = useAuthStore()
  const { isOnline, sync } = useSyncStore()
  const { data: templates } = useTemplates()
  const { data: locations } = useLocations()

  const template = templates?.find(t => t.id === templateId)
  const { data: equipment } = useEquipment(undefined)

  const [selectedLocationId, setSelectedLocationId] = useState<string | undefined>()
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | undefined>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showLocationPicker, setShowLocationPicker] = useState(false)

  if (!template) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator color={Colors.primary} style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const meta = JOURNAL_META[template.type as keyof typeof JOURNAL_META]
  const selectedLocation = locations?.find(l => l.id === selectedLocationId)
  const relevantEquipment = equipment?.filter(e => !selectedLocationId || e.locationId === selectedLocationId)

  const handleSubmit = async (data: Record<string, any>) => {
    if (!selectedLocationId) {
      Alert.alert('Выберите помещение', 'Необходимо указать помещение для записи')
      return
    }

    setIsSubmitting(true)
    const localId = randomUUID()
    const now = new Date().toISOString()

    const entryData = {
      localId,
      templateId,
      locationId: selectedLocationId,
      equipmentId: selectedEquipmentId,
      data,
      createdAt: now,
      updatedAt: now,
      status: 'QUEUED',
    }

    // Save locally first
    await db.createEntry({
      id: localId,
      ...entryData,
      data: JSON.stringify(data),
    })

    // Try online sync if connected
    if (isOnline) {
      try {
        await api.post('/entries', {
          localId,
          templateId,
          locationId: selectedLocationId,
          equipmentId: selectedEquipmentId,
          data,
          createdAt: now,
        })
        await db.updateStatus(localId, 'SYNCED')
      } catch {
        // Will sync later
      }
    }

    await sync()
    setIsSubmitting(false)

    Alert.alert(
      '✓ Запись сохранена',
      isOnline ? 'Запись отправлена на сервер' : 'Запись сохранена локально и отправится при подключении',
      [{ text: 'OK', onPress: () => router.back() }]
    )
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
          <Text style={styles.headerTitle} numberOfLines={1}>{template.name}</Text>
        </View>
        {!isOnline && (
          <View style={styles.offlineBadge}>
            <Text style={styles.offlineText}>Офлайн</Text>
          </View>
        )}
      </View>

      {/* Location selector */}
      <View style={styles.locationBar}>
        <Text style={styles.locationLabel}>Помещение</Text>
        <TouchableOpacity
          style={[styles.locationBtn, !selectedLocationId && styles.locationBtnEmpty]}
          onPress={() => setShowLocationPicker(true)}
        >
          <Text style={[styles.locationBtnText, !selectedLocationId && styles.locationBtnPlaceholder]}>
            {selectedLocation?.name ?? 'Выберите помещение'}
          </Text>
          <Text>›</Text>
        </TouchableOpacity>
      </View>

      {/* Equipment selector (if required) */}
      {template.requiresEquipment && relevantEquipment && relevantEquipment.length > 0 && (
        <View style={styles.locationBar}>
          <Text style={styles.locationLabel}>Оборудование</Text>
          <View style={styles.equipmentRow}>
            {relevantEquipment.map((eq: any) => (
              <TouchableOpacity
                key={eq.id}
                style={[styles.eqChip, selectedEquipmentId === eq.id && styles.eqChipActive]}
                onPress={() => setSelectedEquipmentId(selectedEquipmentId === eq.id ? undefined : eq.id)}
              >
                <Text style={[styles.eqChipText, selectedEquipmentId === eq.id && styles.eqChipTextActive]}>
                  {eq.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Dynamic form */}
      <DynamicForm
        fields={template.fields as any[]}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        submitLabel="Сохранить запись"
      />

      {/* Location picker modal */}
      {showLocationPicker && (
        <View style={styles.pickerOverlay}>
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerTitle}>Выберите помещение</Text>
            {(locations ?? []).filter((l: any) => l.isActive).map((loc: any) => (
              <TouchableOpacity
                key={loc.id}
                style={[styles.pickerItem, selectedLocationId === loc.id && styles.pickerItemActive]}
                onPress={() => { setSelectedLocationId(loc.id); setShowLocationPicker(false) }}
              >
                <Text style={[styles.pickerItemText, selectedLocationId === loc.id && styles.pickerItemTextActive]}>
                  {loc.name}
                </Text>
                {selectedLocationId === loc.id && <Text>✓</Text>}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.pickerCancel} onPress={() => setShowLocationPicker(false)}>
              <Text style={styles.pickerCancelText}>Отмена</Text>
            </TouchableOpacity>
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
  offlineBadge: {
    backgroundColor: Colors.warningLight, borderRadius: Radius.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  offlineText: { ...Typography.small, color: Colors.warning, fontWeight: '600' },
  locationBar: {
    backgroundColor: Colors.white, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  locationLabel: { ...Typography.small, color: Colors.textSecondary, fontWeight: '600', marginBottom: 4 },
  locationBtn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  locationBtnEmpty: { borderColor: Colors.error + '60' },
  locationBtnText: { ...Typography.body, color: Colors.textPrimary },
  locationBtnPlaceholder: { color: Colors.error },
  equipmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: 4 },
  eqChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full,
    borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white,
  },
  eqChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  eqChipText: { ...Typography.caption, color: Colors.textSecondary },
  eqChipTextActive: { color: Colors.white },
  pickerOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: Colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: Spacing.lg, maxHeight: '70%',
  },
  pickerTitle: { ...Typography.h3, color: Colors.textPrimary, marginBottom: Spacing.md, textAlign: 'center' },
  pickerItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  pickerItemActive: { backgroundColor: Colors.primaryLight + '40' },
  pickerItemText: { ...Typography.body, color: Colors.textPrimary },
  pickerItemTextActive: { color: Colors.primary, fontWeight: '600' },
  pickerCancel: { marginTop: Spacing.md, padding: Spacing.md, alignItems: 'center' },
  pickerCancelText: { ...Typography.body, color: Colors.error, fontWeight: '600' },
})
