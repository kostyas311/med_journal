import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Switch, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import DateTimePickerModal from 'react-native-modal-datetime-picker'
import { useState, useEffect } from 'react'
import { Colors, Spacing, Radius, Typography } from '../constants/theme'

export interface FieldDefinition {
  key: string
  label: string
  type: 'text' | 'number' | 'select' | 'multiselect' | 'date' | 'time' | 'boolean' | 'computed' | 'textarea'
  required: boolean
  order: number
  placeholder?: string
  hint?: string
  defaultValue?: any
  options?: Array<{ label: string; value: string }>
  unit?: string
  validation?: { min?: number; max?: number; warningMin?: number; warningMax?: number }
  computedFrom?: string[]
  computedFormula?: string
}

interface DynamicFormProps {
  fields: FieldDefinition[]
  defaultValues?: Record<string, any>
  onSubmit: (data: Record<string, any>) => void | Promise<void>
  isSubmitting?: boolean
  submitLabel?: string
}

function getSmartDefault(field: FieldDefinition) {
  if (field.defaultValue === 'today') return format(new Date(), 'yyyy-MM-dd')
  if (field.defaultValue === 'now') return format(new Date(), 'HH:mm')
  return field.defaultValue ?? ''
}

function computeValue(formula: string, values: Record<string, any>, sources: string[]): string {
  if (formula === 'duration') {
    const [from, to] = sources
    const t1 = values[from], t2 = values[to]
    if (!t1 || !t2) return ''
    try {
      const [h1, m1] = t1.split(':').map(Number)
      const [h2, m2] = t2.split(':').map(Number)
      const mins = (h2 * 60 + m2) - (h1 * 60 + m1)
      if (mins < 0) return ''
      return String(mins)
    } catch { return '' }
  }
  return ''
}

export default function DynamicForm({ fields, defaultValues, onSubmit, isSubmitting, submitLabel = 'Сохранить' }: DynamicFormProps) {
  const sortedFields = [...fields].sort((a, b) => a.order - b.order)

  const buildDefaults = () => {
    const d: Record<string, any> = {}
    for (const f of sortedFields) {
      d[f.key] = defaultValues?.[f.key] ?? getSmartDefault(f)
    }
    return d
  }

  const { control, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: buildDefaults(),
  })

  const allValues = watch()

  const [datePickerConfig, setDatePickerConfig] = useState<{ key: string; mode: 'date' | 'time' } | null>(null)

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {sortedFields.map(field => {
          if (field.type === 'computed') {
            const computed = computeValue(field.computedFormula ?? '', allValues, field.computedFrom ?? [])
            return (
              <View key={field.key} style={styles.fieldGroup}>
                <Text style={styles.label}>{field.label}</Text>
                <View style={[styles.input, styles.computedInput]}>
                  <Text style={styles.computedText}>{computed || '—'} {field.unit ?? ''}</Text>
                  <Text style={styles.computedBadge}>Авто</Text>
                </View>
              </View>
            )
          }

          return (
            <Controller
              key={field.key}
              control={control}
              name={field.key}
              rules={field.required ? { required: `Поле "${field.label}" обязательно` } : {}}
              render={({ field: { onChange, value, onBlur } }) => (
                <FieldRenderer
                  definition={field}
                  value={value}
                  onChange={onChange}
                  onBlur={onBlur}
                  error={(errors[field.key] as any)?.message}
                  allValues={allValues}
                  onOpenPicker={setDatePickerConfig}
                />
              )}
            />
          )
        })}

        <TouchableOpacity
          style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={isSubmitting}
          activeOpacity={0.85}
        >
          <Text style={styles.submitText}>{isSubmitting ? 'Сохранение...' : submitLabel}</Text>
        </TouchableOpacity>
      </ScrollView>

      {datePickerConfig && (
        <DateTimePickerModal
          isVisible
          mode={datePickerConfig.mode}
          locale="ru_RU"
          onConfirm={(date) => {
            // This would need to be properly connected — simplified for now
            setDatePickerConfig(null)
          }}
          onCancel={() => setDatePickerConfig(null)}
        />
      )}
    </KeyboardAvoidingView>
  )
}

function FieldRenderer({ definition: f, value, onChange, onBlur, error, allValues, onOpenPicker }: any) {
  const warningMin = f.validation?.warningMin
  const warningMax = f.validation?.warningMax
  const numVal = parseFloat(value)
  const hasWarning = f.type === 'number' && !isNaN(numVal) &&
    ((warningMin !== undefined && numVal < warningMin) || (warningMax !== undefined && numVal > warningMax))

  if (f.type === 'text' || f.type === 'number' || f.type === 'textarea') {
    return (
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>
          {f.label}{f.required ? <Text style={styles.required}> *</Text> : ''}
          {f.unit ? <Text style={styles.unit}>  {f.unit}</Text> : ''}
        </Text>
        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              f.type === 'textarea' && styles.textarea,
              error && styles.inputError,
              hasWarning && styles.inputWarning,
            ]}
            placeholder={f.placeholder ?? ''}
            placeholderTextColor={Colors.textMuted}
            keyboardType={f.type === 'number' ? 'decimal-pad' : 'default'}
            multiline={f.type === 'textarea'}
            numberOfLines={f.type === 'textarea' ? 3 : 1}
            value={String(value ?? '')}
            onChangeText={onChange}
            onBlur={onBlur}
          />
        </View>
        {hasWarning && <Text style={styles.warningText}>⚠️ Значение выходит за пределы нормы</Text>}
        {f.hint && !error && !hasWarning && <Text style={styles.hint}>{f.hint}</Text>}
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>
    )
  }

  if (f.type === 'date' || f.type === 'time') {
    const displayValue = f.type === 'date'
      ? (value ? format(new Date(value), 'd MMMM yyyy', { locale: ru }) : 'Выбрать...')
      : (value || 'Выбрать...')

    return (
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>
          {f.label}{f.required ? <Text style={styles.required}> *</Text> : ''}
        </Text>
        <TouchableOpacity
          style={[styles.input, styles.selectInput, error && styles.inputError]}
          onPress={() => onOpenPicker({ key: f.key, mode: f.type })}
        >
          <Text style={value ? styles.selectValue : styles.selectPlaceholder}>{displayValue}</Text>
          <Text style={styles.selectArrow}>🕐</Text>
        </TouchableOpacity>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>
    )
  }

  if (f.type === 'select') {
    return (
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>
          {f.label}{f.required ? <Text style={styles.required}> *</Text> : ''}
        </Text>
        <View style={styles.optionsWrap}>
          {(f.options ?? []).map((opt: any) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.optionChip, value === opt.value && styles.optionChipActive]}
              onPress={() => onChange(opt.value)}
            >
              <Text style={[styles.optionText, value === opt.value && styles.optionTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>
    )
  }

  if (f.type === 'multiselect') {
    const selected: string[] = Array.isArray(value) ? value : []
    return (
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>{f.label}</Text>
        <View style={styles.optionsWrap}>
          {(f.options ?? []).map((opt: any) => {
            const isSelected = selected.includes(opt.value)
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.optionChip, isSelected && styles.optionChipActive]}
                onPress={() => {
                  onChange(isSelected ? selected.filter(v => v !== opt.value) : [...selected, opt.value])
                }}
              >
                <Text style={[styles.optionText, isSelected && styles.optionTextActive]}>
                  {isSelected ? '✓ ' : ''}{opt.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>
    )
  }

  if (f.type === 'boolean') {
    return (
      <View style={[styles.fieldGroup, styles.boolRow]}>
        <Text style={styles.label}>{f.label}</Text>
        <Switch
          value={!!value}
          onValueChange={onChange}
          trackColor={{ false: Colors.border, true: Colors.primary }}
          thumbColor={Colors.white}
        />
      </View>
    )
  }

  return null
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  fieldGroup: { marginBottom: Spacing.lg },
  label: { ...Typography.caption, color: Colors.textSecondary, marginBottom: 6, fontWeight: '600' },
  required: { color: Colors.error },
  unit: { color: Colors.textMuted, fontWeight: '400' },
  input: {
    height: 52, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.sm, paddingHorizontal: Spacing.md,
    ...Typography.body, color: Colors.textPrimary,
    backgroundColor: Colors.white,
  },
  textarea: { height: 96, paddingTop: 12, textAlignVertical: 'top' },
  inputError: { borderColor: Colors.error },
  inputWarning: { borderColor: Colors.warning },
  inputRow: {},
  computedInput: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  computedText: { ...Typography.bodyMedium, color: Colors.textPrimary },
  computedBadge: { ...Typography.small, color: Colors.textSecondary, backgroundColor: Colors.border, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  selectInput: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectValue: { ...Typography.body, color: Colors.textPrimary },
  selectPlaceholder: { ...Typography.body, color: Colors.textMuted },
  selectArrow: { fontSize: 18 },
  optionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  optionChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full,
    borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white,
  },
  optionChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optionText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  optionTextActive: { color: Colors.white },
  boolRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hint: { ...Typography.small, color: Colors.textMuted, marginTop: 4 },
  warningText: { ...Typography.caption, color: Colors.warning, marginTop: 4 },
  errorText: { ...Typography.small, color: Colors.error, marginTop: 4 },
  submitBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    height: 56, justifyContent: 'center', alignItems: 'center',
    marginTop: Spacing.lg,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { ...Typography.bodyMedium, color: Colors.white, fontWeight: '700', fontSize: 17 },
})
