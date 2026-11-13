import { describe, expect, it } from 'vitest'
import { cn } from './cn.ts'

describe('cn', () => {
  it('joins truthy class names with single spaces', () => {
    expect(cn('btn', 'btn-primary')).toBe('btn btn-primary')
  })

  it('drops falsy values so conditions can be inlined', () => {
    const isActive = false
    expect(cn('btn', isActive && 'active', null, undefined, '', 'block')).toBe('btn block')
  })

  it('returns an empty string when nothing is truthy', () => {
    expect(cn(false, null)).toBe('')
  })
})
