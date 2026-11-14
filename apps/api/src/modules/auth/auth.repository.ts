import { eq } from 'drizzle-orm'
import type { Db } from '../../db/client.ts'
import { users, type UserRow } from '../../db/schema.ts'

export const createUserRepository = (db: Db) => {
  const findById = async (id: number): Promise<UserRow | null> =>
    (await db.select().from(users).where(eq(users.id, id)).limit(1))[0] ?? null

  return {
    findById,

    findByEmail: async (email: string): Promise<UserRow | null> =>
      (await db.select().from(users).where(eq(users.email, email)).limit(1))[0] ?? null,

    create: async (email: string, passwordHash: string): Promise<UserRow> => {
      const [inserted] = await db.insert(users).values({ email, passwordHash }).$returningId()
      const user = inserted && (await findById(inserted.id))
      if (!user) throw new Error('User insert did not return a row')
      return user
    },
  }
}

export type UserRepository = ReturnType<typeof createUserRepository>
