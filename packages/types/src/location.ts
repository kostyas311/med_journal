import { z } from 'zod'

export const LocationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(200),
  code: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean(),
})
export type Location = z.infer<typeof LocationSchema>

export const CreateLocationSchema = z.object({
  name: z.string().min(1, 'Введите название помещения').max(200),
  code: z.string().optional(),
  description: z.string().optional(),
})
export type CreateLocation = z.infer<typeof CreateLocationSchema>
