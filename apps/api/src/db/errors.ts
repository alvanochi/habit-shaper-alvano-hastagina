/** True for MySQL duplicate-key errors, whether raw from mysql2 or wrapped by Drizzle (`cause`). */
export const isDuplicateKeyError = (error: unknown): boolean => {
  const code = (value: unknown) =>
    typeof value === 'object' && value !== null && 'code' in value ? value.code : undefined
  const cause =
    typeof error === 'object' && error !== null && 'cause' in error ? error.cause : undefined
  return code(error) === 'ER_DUP_ENTRY' || code(cause) === 'ER_DUP_ENTRY'
}
