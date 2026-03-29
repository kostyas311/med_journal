export const Colors = {
  primary: '#1D4ED8',
  primaryLight: '#DBEAFE',
  primaryDark: '#1E3A8A',
  surface: '#F8FAFC',
  white: '#FFFFFF',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  success: '#16A34A',
  successLight: '#DCFCE7',
  conflict: '#EA580C',
  conflictLight: '#FFEDD5',
  queued: '#CA8A04',
  queuedLight: '#FEF9C3',
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
}

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
}

export const Typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 36 },
  h2: { fontSize: 22, fontWeight: '700' as const, lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: '600' as const, lineHeight: 26 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  bodyMedium: { fontSize: 16, fontWeight: '500' as const, lineHeight: 24 },
  caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  small: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
}

export const STATUS_COLORS = {
  SYNCED: { bg: Colors.successLight, text: Colors.success, label: 'Синхронизировано' },
  QUEUED: { bg: Colors.queuedLight, text: Colors.queued, label: 'В очереди' },
  DRAFT: { bg: Colors.border, text: Colors.textSecondary, label: 'Черновик' },
  SYNC_ERROR: { bg: Colors.errorLight, text: Colors.error, label: 'Ошибка' },
  CONFLICT: { bg: Colors.conflictLight, text: Colors.conflict, label: 'Конфликт' },
}

export const JOURNAL_META = {
  CLEANING: { icon: '🧹', label: 'Текущая уборка', color: '#0EA5E9' },
  GENERAL_CLEANING: { icon: '🫧', label: 'Генеральная уборка', color: '#8B5CF6' },
  LAMP: { icon: '💡', label: 'Бактерицидная лампа', color: '#F59E0B' },
  TEMP_HUMIDITY: { icon: '🌡️', label: 'Температура / влажность', color: '#10B981' },
  REFRIGERATION: { icon: '❄️', label: 'Холодильное оборудование', color: '#3B82F6' },
  ALCOHOL: { icon: '🧴', label: 'Спиртосодержащие средства', color: '#EC4899' },
  WASTE: { icon: '🗑️', label: 'Медицинские отходы', color: '#6B7280' },
  EMERGENCY: { icon: '⚠️', label: 'Аварийные ситуации', color: '#EF4444' },
}
