import type { LoginInput, RegisterInput, UserDto } from '@habit-shaper/shared'
import { isDuplicateKeyError } from '../../db/errors.ts'
import type { UserRow } from '../../db/schema.ts'
import { HttpError } from '../../lib/http-error.ts'
import { hashPassword, verifyPassword } from '../../lib/password.ts'
import type { UserRepository } from './auth.repository.ts'

const toUserDto = (user: UserRow): UserDto => ({
  id: user.id,
  email: user.email,
  createdAt: user.createdAt.toISOString(),
})

const emailTaken = () =>
  new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.', {
    email: ['An account with this email already exists.'],
  })

// Same message for unknown email and wrong password, so the login form cannot be used to find accounts.
const invalidCredentials = () =>
  new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')

export const unauthenticated = () =>
  new HttpError(401, 'UNAUTHENTICATED', 'Please log in to continue.')

export const createAuthService = (users: UserRepository) => {
  // Hashed once; unknown emails are still checked against it so both paths take the same time.
  let dummyHash: Promise<string> | undefined
  const timingEqualizer = () => (dummyHash ??= hashPassword('timing-equalizer-not-a-real-password'))

  return {
    register: async ({ email, password }: RegisterInput): Promise<UserDto> => {
      if (await users.findByEmail(email)) throw emailTaken()
      try {
        return toUserDto(await users.create(email, await hashPassword(password)))
      } catch (error) {
        // Two sign-ups racing for the same email: the unique key decides.
        if (isDuplicateKeyError(error)) throw emailTaken()
        throw error
      }
    },

    // shortcut: no rate limiting on login; add a per-IP + per-email limiter before a public launch.
    login: async ({ email, password }: LoginInput): Promise<UserDto> => {
      const user = await users.findByEmail(email)
      if (!user) {
        await verifyPassword(password, await timingEqualizer())
        throw invalidCredentials()
      }
      if (!(await verifyPassword(password, user.passwordHash))) throw invalidCredentials()
      return toUserDto(user)
    },

    /** The session can outlive the account (deleted user): treat that as logged out. */
    me: async (userId: number): Promise<UserDto> => {
      const user = await users.findById(userId)
      if (!user) throw unauthenticated()
      return toUserDto(user)
    },
  }
}

export type AuthService = ReturnType<typeof createAuthService>
