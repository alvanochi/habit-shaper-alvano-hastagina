import { z } from 'zod'
import {
  createGoalSchema,
  createHabitSchema,
  isoDateSchema,
  loginSchema,
  registerFormSchema,
} from '@habit-shaper/shared'

/*
 * Form adapters. TanStack Form needs a schema whose *input* is exactly the form's values, and HTML
 * inputs always produce strings. Each adapter keeps the shared API rule for every field and only
 * changes how the raw string is read, so client and server validation cannot drift.
 */

/** A number typed into an <input>/<select>: required as text, then checked by the shared rule. */
const numberFromString = (required: string, rule: z.ZodType<number, unknown>) =>
  z
    .string()
    .trim()
    .min(1, required)
    .transform((value, ctx) => {
      const result = rule.safeParse(value)
      if (result.success) return result.data
      result.error.issues.forEach((issue) =>
        ctx.addIssue({ code: 'custom', message: issue.message }),
      )
      return z.NEVER
    })

export const habitFormSchema = createHabitSchema.extend({
  // The textarea always gives a string; "" means "no description" and becomes null on submit.
  description: z.string().trim().max(500, 'Keep the description under 500 characters.'),
})
export type HabitFormValues = z.input<typeof habitFormSchema>

export const goalFormSchema = createGoalSchema.extend({
  habitId: numberFromString('Pick a habit.', createGoalSchema.shape.habitId),
  targetDays: numberFromString('Enter a number of days.', createGoalSchema.shape.targetDays),
  // An empty date input means "no deadline", not an invalid date.
  deadline: z
    .union([z.literal(''), isoDateSchema])
    .transform((value) => (value === '' ? null : value)),
})
export type GoalFormValues = z.input<typeof goalFormSchema>

/** Both auth forms share one value shape; login simply ignores the confirmation field. */
export const loginFormSchema = loginSchema.extend({ confirmPassword: z.string() })
export { registerFormSchema }
export type AuthFormValues = z.input<typeof loginFormSchema>
