import type { ErrorHandler, NotFoundHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { ApiErrorBody } from '@habit-shaper/shared'
import { HttpError } from '../lib/http-error.ts'

const body = (code: string, message: string, details?: Record<string, string[]>): ApiErrorBody => ({
  error: details ? { code, message, details } : { code, message },
})

export const errorHandler: ErrorHandler = (error, c) => {
  if (error instanceof HttpError) {
    return c.json(body(error.code, error.message, error.details), error.status)
  }
  // Hono's own errors (e.g. malformed JSON body) carry a safe status and message.
  if (error instanceof HTTPException) {
    return c.json(body('BAD_REQUEST', error.message || 'Bad request.'), error.status)
  }
  console.error('Unhandled error:', error)
  return c.json(body('INTERNAL_ERROR', 'Something went wrong. Please try again.'), 500)
}

export const notFoundHandler: NotFoundHandler = (c) =>
  c.json(body('NOT_FOUND', `Route ${c.req.method} ${c.req.path} not found.`), 404)
