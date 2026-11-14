import { describe, expect, it } from 'vitest'
import { isDuplicateKeyError } from './errors.ts'

describe('isDuplicateKeyError', () => {
  it('detects a raw mysql2 error', () => {
    expect(isDuplicateKeyError({ code: 'ER_DUP_ENTRY' })).toBe(true)
  })

  it('detects the error Drizzle wraps in DrizzleQueryError.cause (seen against real MySQL)', () => {
    expect(
      isDuplicateKeyError(new Error('Failed query', { cause: { code: 'ER_DUP_ENTRY' } })),
    ).toBe(true)
  })

  it('ignores other errors and non-objects', () => {
    expect(
      isDuplicateKeyError(new Error('Failed query', { cause: { code: 'ER_NO_REFERENCED_ROW_2' } })),
    ).toBe(false)
    expect(isDuplicateKeyError('ER_DUP_ENTRY')).toBe(false)
    expect(isDuplicateKeyError(null)).toBe(false)
  })
})
