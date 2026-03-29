import { z } from 'zod'

export const ExportFormatSchema = z.enum(['pdf', 'xlsx'])
export type ExportFormat = z.infer<typeof ExportFormatSchema>

export const ExportRequestSchema = z.object({
  templateId: z.string().uuid(),
  from: z.string().datetime(),
  to: z.string().datetime(),
  locationId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  format: ExportFormatSchema,
})
export type ExportRequest = z.infer<typeof ExportRequestSchema>

export const ExportResponseSchema = z.object({
  url: z.string(),
  filename: z.string(),
  generatedAt: z.string().datetime(),
})
export type ExportResponse = z.infer<typeof ExportResponseSchema>
