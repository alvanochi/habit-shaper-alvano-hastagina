import { z } from 'zod'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(255, 'Email is too long.')
  .pipe(z.email({ error: 'Enter a valid email address.' }))

const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`)

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})
export type RegisterInput = z.infer<typeof registerSchema>

/** Login only checks presence; strength rules belong to registration. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(PASSWORD_MAX_LENGTH),
})
export type LoginInput = z.infer<typeof loginSchema>

/** Register form on the web adds a confirmation field that never reaches the API. */
export const registerFormSchema = registerSchema
  .extend({ confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match.',
  })
export type RegisterFormInput = z.infer<typeof registerFormSchema>

export interface UserDto {
  id: number
  email: string
  createdAt: string
}
