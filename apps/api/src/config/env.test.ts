import { describe, expect, it } from 'vitest'
import { loadEnv } from './env.ts'

const base = {
  DB_USER: 'habit',
  DB_PASSWORD: 'secret',
  DB_NAME: 'habit_shaper',
  JWT_SECRET: 'x'.repeat(32),
}

describe('loadEnv', () => {
  it('applies defaults and coerces types', () => {
    const env = loadEnv(base)
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      DB_HOST: 'localhost',
      DB_PORT: 3306,
      COOKIE_SECURE: false,
    })
  })

  it('parses explicit values', () => {
    const env = loadEnv({ ...base, PORT: '8080', DB_PORT: '3307', COOKIE_SECURE: 'true' })
    expect(env.PORT).toBe(8080)
    expect(env.DB_PORT).toBe(3307)
    expect(env.COOKIE_SECURE).toBe(true)
  })

  it('lists every invalid variable in one error', () => {
    expect(() => loadEnv({ JWT_SECRET: 'short' })).toThrowError(
      /DB_USER[\s\S]*DB_NAME[\s\S]*JWT_SECRET: JWT_SECRET must be at least 32 characters/,
    )
  })
})
