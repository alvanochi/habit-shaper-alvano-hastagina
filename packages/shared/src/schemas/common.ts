import { z } from 'zod'

/** Calendar date without time, e.g. "2026-11-13". All habit days are stored and exchanged in this form. */
export const isoDateSchema = z.iso.date({ error: 'Use the format YYYY-MM-DD.' })
export type IsoDate = z.infer<typeof isoDateSchema>

/** Numeric id coming from a URL segment. */
export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
})

/** Error body returned by every failing API call. */
export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: Record<string, string[]>
  }
}
