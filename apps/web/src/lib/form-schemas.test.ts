import { describe, expect, it } from 'vitest'
import {
  goalFormSchema,
  habitFormSchema,
  loginFormSchema,
  registerFormSchema,
} from './form-schemas.ts'

const messages = (result: {
  success: boolean
  error?: { issues: { path: PropertyKey[]; message: string }[] }
}) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  )

describe('goalFormSchema', () => {
  it('turns form strings into the API input', () => {
    expect(
      goalFormSchema.parse({ title: ' Read ', habitId: '3', targetDays: '30', deadline: '' }),
    ).toEqual({
      title: 'Read',
      habitId: 3,
      targetDays: 30,
      deadline: null,
    })
  })

  it('keeps the shared rules and messages', () => {
    const result = goalFormSchema.safeParse({
      title: '',
      habitId: '',
      targetDays: '0',
      deadline: '31-12-2026',
    })
    expect(messages(result)).toEqual({
      title: 'Give the goal a title.',
      habitId: 'Pick a habit.',
      targetDays: 'Target must be at least 1 day.',
      deadline: 'Use the format YYYY-MM-DD.',
    })
  })

  it('rejects non-whole target days', () => {
    expect(
      messages(
        goalFormSchema.safeParse({ title: 'x', habitId: '1', targetDays: '2.5', deadline: '' }),
      ),
    ).toEqual({
      targetDays: 'Use whole days.',
    })
  })
})

describe('habitFormSchema', () => {
  it('accepts an empty description and validates the rest like the API', () => {
    expect(
      habitFormSchema.safeParse({
        name: 'Read',
        description: '',
        type: 'build',
        startDate: '2026-11-13',
      }).success,
    ).toBe(true)
    expect(
      messages(
        habitFormSchema.safeParse({ name: '  ', description: '', type: 'build', startDate: '' }),
      ),
    ).toEqual({
      name: 'Give the habit a name.',
      startDate: 'Use the format YYYY-MM-DD.',
    })
  })
})

describe('auth form schemas', () => {
  it('login ignores the confirmation field', () => {
    expect(
      loginFormSchema.safeParse({ email: 'a@b.co', password: 'x', confirmPassword: '' }).success,
    ).toBe(true)
  })

  it('register requires matching passwords', () => {
    const result = registerFormSchema.safeParse({
      email: 'a@b.co',
      password: 'correct-horse',
      confirmPassword: 'nope',
    })
    expect(messages(result)).toEqual({ confirmPassword: 'Passwords do not match.' })
  })
})
