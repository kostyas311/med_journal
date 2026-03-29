import { z } from 'zod'

export const EquipmentTypeSchema = z.enum([
  'refrigerator',  // Холодильник
  'uv_lamp',       // УФ бактерицидная лампа
  'other',
])
export type EquipmentType = z.infer<typeof EquipmentTypeSchema>

export const EquipmentSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  locationId: z.string().uuid(),
  locationName: z.string().optional(),
  type: EquipmentTypeSchema,
  serialNo: z.string().optional(),
  isActive: z.boolean(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  // Для лампы: { lampType: "ОБН-150", resourceHours: 8000, commissionedAt: "2023-08-31", areaM2: 16.8 }
  // Для холодильника: { thermometerCount: 2, hasIndicator: true }
})
export type Equipment = z.infer<typeof EquipmentSchema>

export const CreateEquipmentSchema = z.object({
  name: z.string().min(1),
  locationId: z.string().uuid(),
  type: EquipmentTypeSchema,
  serialNo: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})
export type CreateEquipment = z.infer<typeof CreateEquipmentSchema>
