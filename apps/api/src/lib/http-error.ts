import type { ContentfulStatusCode } from 'hono/utils/http-status'

/** Expected failure that maps straight to an HTTP response. Anything else becomes a 500. */
export class HttpError extends Error {
  readonly status: ContentfulStatusCode
  readonly code: string
  readonly details: Record<string, string[]> | undefined

  constructor(
    status: ContentfulStatusCode,
    code: string,
    message: string,
    details?: Record<string, string[]>,
  ) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export const notFound = (resource: string) =>
  new HttpError(404, 'NOT_FOUND', `${resource} not found.`)

export const validationError = (message: string, details?: Record<string, string[]>) =>
  new HttpError(422, 'VALIDATION_ERROR', message, details)
