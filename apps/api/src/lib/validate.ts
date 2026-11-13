import { zValidator } from '@hono/zod-validator'
import type { ValidationTargets } from 'hono'
import type { ZodType } from 'zod'
import { validationError } from './http-error.ts'

/** Groups zod issues by field: { email: ['Enter a valid email address.'] }. Root issues use "_". */
const issuesByField = (issues: { path: PropertyKey[]; message: string }[]) =>
  issues.reduce<Record<string, string[]>>((fields, issue) => {
    const field = issue.path.map(String).join('.') || '_'
    return { ...fields, [field]: [...(fields[field] ?? []), issue.message] }
  }, {})

/** zValidator that fails with our standard 422 error shape instead of the library default. */
export const validate = <Target extends keyof ValidationTargets, Schema extends ZodType>(
  target: Target,
  schema: Schema,
) =>
  zValidator(target, schema, (result) => {
    if (!result.success) {
      throw validationError('Some fields are invalid.', issuesByField(result.error.issues))
    }
  })
