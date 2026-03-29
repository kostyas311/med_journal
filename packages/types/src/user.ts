import { z } from 'zod'

export const RoleSchema = z.enum(['EMPLOYEE', 'ADMIN'])
export type Role = z.infer<typeof RoleSchema>

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1).max(200),
  role: RoleSchema,
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  lastLogin: z.string().datetime().nullable(),
})
export type User = z.infer<typeof UserSchema>

export const LoginRequestSchema = z.object({
  email: z.string().email({ message: 'Введите корректный email' }),
  password: z.string().min(6, { message: 'Пароль должен быть не менее 6 символов' }),
})
export type LoginRequest = z.infer<typeof LoginRequestSchema>

export const LoginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: UserSchema,
})
export type LoginResponse = z.infer<typeof LoginResponseSchema>

export const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(200),
  password: z.string().min(6),
  role: RoleSchema.default('EMPLOYEE'),
})
export type CreateUser = z.infer<typeof CreateUserSchema>
