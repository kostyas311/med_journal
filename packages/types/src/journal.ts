import { z } from 'zod'

export const JournalTypeSchema = z.enum([
  'CLEANING',          // Текущая уборка
  'GENERAL_CLEANING',  // Генеральная уборка
  'LAMP',              // Бактерицидная лампа
  'TEMP_HUMIDITY',     // Температурно-влажностный режим (Гигрометр)
  'REFRIGERATION',     // Холодильное оборудование
  'ALCOHOL',           // Учёт спиртосодержащих средств
  'WASTE',             // Обращение с медицинскими отходами
  'EMERGENCY',         // Аварийных ситуаций (Post-MVP)
])
export type JournalType = z.infer<typeof JournalTypeSchema>

export const FieldTypeSchema = z.enum([
  'text',
  'number',
  'select',
  'multiselect',
  'date',
  'time',
  'boolean',
  'computed',
  'textarea',
])
export type FieldType = z.infer<typeof FieldTypeSchema>

export const FieldOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
})
export type FieldOption = z.infer<typeof FieldOptionSchema>

export const FieldValidationSchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z.string().optional(),
  warningMin: z.number().optional(),
  warningMax: z.number().optional(),
})
export type FieldValidation = z.infer<typeof FieldValidationSchema>

export const FieldDefinitionSchema = z.object({
  key: z.string(),
  label: z.string(),
  type: FieldTypeSchema,
  required: z.boolean(),
  order: z.number(),
  placeholder: z.string().optional(),
  hint: z.string().optional(),
  defaultValue: z.unknown().optional(),
  options: z.array(FieldOptionSchema).optional(),
  validation: FieldValidationSchema.optional(),
  computedFrom: z.array(z.string()).optional(),
  computedFormula: z.string().optional(),
  unit: z.string().optional(), // "°C", "мл", "кг", "мин"
})
export type FieldDefinition = z.infer<typeof FieldDefinitionSchema>

export const JournalTemplateSchema = z.object({
  id: z.string().uuid(),
  type: JournalTypeSchema,
  name: z.string(),
  description: z.string().optional(),
  version: z.number(),
  fields: z.array(FieldDefinitionSchema),
  isActive: z.boolean(),
  requiresLocation: z.boolean().default(true),
  requiresEquipment: z.boolean().default(false),
  createdAt: z.string().datetime(),
})
export type JournalTemplate = z.infer<typeof JournalTemplateSchema>

// Предопределённые шаблоны (конфигурация)

export const JOURNAL_ICONS: Record<JournalType, string> = {
  CLEANING: 'broom',
  GENERAL_CLEANING: 'spray-can',
  LAMP: 'sun',
  TEMP_HUMIDITY: 'thermometer',
  REFRIGERATION: 'snowflake',
  ALCOHOL: 'flask',
  WASTE: 'trash-2',
  EMERGENCY: 'alert-triangle',
}

export const JOURNAL_LABELS: Record<JournalType, string> = {
  CLEANING: 'Текущая уборка',
  GENERAL_CLEANING: 'Генеральная уборка',
  LAMP: 'Бактерицидная лампа',
  TEMP_HUMIDITY: 'Температура и влажность',
  REFRIGERATION: 'Холодильное оборудование',
  ALCOHOL: 'Спиртосодержащие средства',
  WASTE: 'Медицинские отходы',
  EMERGENCY: 'Аварийные ситуации',
}
