import { describe, expect, it } from 'vitest'
import {
  createGoalSchema,
  createHabitSchema,
  habitDetailQuerySchema,
  habitLogParamsSchema,
  idParamSchema,
  loginSchema,
  registerFormSchema,
  registerSchema,
  updateGoalSchema,
  updateHabitSchema,
} from '../index.ts'

// These schemas are the API contract: the API validates with them and the web forms reuse them.
const issues = (result: {
  success: boolean
  error?: { issues: { path: PropertyKey[]; message: string }[] }
}) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  )

describe('auth schemas', () => {
  it('normalises the email and enforces password length on register', () => {
    expect(registerSchema.parse({ email: '  Me@Example.COM ', password: '12345678' })).toEqual({
      email: 'me@example.com',
      password: '12345678',
    })
    expect(issues(registerSchema.safeParse({ email: 'nope', password: '1234567' }))).toEqual({
      email: 'Enter a valid email address.',
      password: 'Password must be at least 8 characters.',
    })
    expect(registerSchema.safeParse({ email: 'a@b.co', password: 'x'.repeat(129) }).success).toBe(
      false,
    )
  })

  it('only requires a non-empty password to log in', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true)
    expect(issues(loginSchema.safeParse({ email: 'a@b.co', password: '' }))).toEqual({
      password: 'Enter your password.',
    })
  })

  it('checks the confirmation only on the register form', () => {
    expect(
      issues(
        registerFormSchema.safeParse({
          email: 'a@b.co',
          password: '12345678',
          confirmPassword: 'x',
        }),
      ),
    ).toEqual({ confirmPassword: 'Passwords do not match.' })
  })
})

describe('habit schemas', () => {
  it('trims input and turns an empty description into null', () => {
    expect(
      createHabitSchema.parse({
        name: ' Read ',
        description: '  ',
        type: 'break',
        startDate: '2026-11-01',
      }),
    ).toEqual({ name: 'Read', description: null, type: 'break', startDate: '2026-11-01' })
  })

  it('rejects bad names, types and dates with readable messages', () => {
    expect(
      issues(
        createHabitSchema.safeParse({
          name: 'x'.repeat(101),
          type: 'maybe',
          startDate: '2026-02-30',
        }),
      ),
    ).toEqual({
      name: 'Keep the name under 100 characters.',
      type: 'Choose build or break.',
      startDate: 'Use the format YYYY-MM-DD.',
    })
  })

  it('does not let an update change the type and requires at least one field', () => {
    expect(updateHabitSchema.parse({ name: 'New', type: 'break' })).toEqual({ name: 'New' })
    expect(issues(updateHabitSchema.safeParse({}))).toEqual({ '': 'Nothing to update.' })
  })

  it('validates route params and the history window', () => {
    expect(idParamSchema.parse({ id: '7' })).toEqual({ id: 7 })
    expect(idParamSchema.safeParse({ id: 'abc' }).success).toBe(false)
    expect(habitLogParamsSchema.safeParse({ id: '1', date: '13-11-2026' }).success).toBe(false)
    expect(habitDetailQuerySchema.parse({})).toEqual({ weeks: 8 })
    expect(habitDetailQuerySchema.safeParse({ weeks: '53' }).success).toBe(false)
  })
})

describe('goal schemas', () => {
  it('coerces numbers, allows a missing or null deadline', () => {
    expect(createGoalSchema.parse({ habitId: '2', title: ' Go ', targetDays: '30' })).toEqual({
      habitId: 2,
      title: 'Go',
      targetDays: 30,
    })
    expect(
      createGoalSchema.parse({ habitId: 2, title: 'Go', targetDays: 3, deadline: null }).deadline,
    ).toBeNull()
  })

  it('bounds the target and needs a field to update', () => {
    expect(
      issues(createGoalSchema.safeParse({ habitId: 1, title: 'x', targetDays: 3651 })),
    ).toEqual({
      targetDays: 'Target must be at most 3650 days.',
    })
    expect(updateGoalSchema.safeParse({}).success).toBe(false)
    expect(updateGoalSchema.parse({ deadline: null })).toEqual({ deadline: null })
  })
})
