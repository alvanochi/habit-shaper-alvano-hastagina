import type {
  ApiErrorBody,
  CreateGoalInput,
  CreateHabitInput,
  GoalDto,
  HabitDetailDto,
  HabitSummaryDto,
  IsoDate,
  LoginInput,
  RegisterInput,
  UpdateGoalInput,
  UpdateHabitInput,
  UserDto,
} from '@habit-shaper/shared'
import { browserTimeZone } from './dates.ts'

/** A failed API call with the server's error code and per-field messages, ready for forms and toasts. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: Record<string, string[]>

  constructor(
    status: number,
    code: string,
    message: string,
    details: Record<string, string[]> = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const isApiErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === 'object' && value !== null && 'error' in value

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

/**
 * Same-origin fetch: nginx (Docker) or the Vite proxy (dev) forwards /api to the API,
 * so the httpOnly session cookie is sent automatically and no CORS is involved.
 */
export const request = async <T>(method: Method, path: string, body?: unknown): Promise<T> => {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'X-Timezone': browserTimeZone(),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Cannot reach the server. Check your connection and try again.',
    )
  }

  if (response.status === 204) return undefined as T

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    if (isApiErrorBody(payload)) {
      const { code, message, details } = payload.error
      throw new ApiError(response.status, code, message, details)
    }
    throw new ApiError(response.status, 'UNKNOWN_ERROR', 'Something went wrong. Please try again.')
  }
  return payload as T
}

/** Typed endpoints, one per route in docs/api.md. */
export const api = {
  auth: {
    me: () => request<{ user: UserDto }>('GET', '/auth/me').then((r) => r.user),
    login: (input: LoginInput) =>
      request<{ user: UserDto }>('POST', '/auth/login', input).then((r) => r.user),
    register: (input: RegisterInput) =>
      request<{ user: UserDto }>('POST', '/auth/register', input).then((r) => r.user),
    logout: () => request<void>('POST', '/auth/logout'),
  },
  habits: {
    list: () => request<{ habits: HabitSummaryDto[] }>('GET', '/habits').then((r) => r.habits),
    get: (id: number, weeks?: number) =>
      request<{ habit: HabitDetailDto }>(
        'GET',
        `/habits/${id}${weeks ? `?weeks=${weeks}` : ''}`,
      ).then((r) => r.habit),
    create: (input: CreateHabitInput) =>
      request<{ habit: HabitSummaryDto }>('POST', '/habits', input).then((r) => r.habit),
    update: (id: number, input: UpdateHabitInput) =>
      request<{ habit: HabitSummaryDto }>('PATCH', `/habits/${id}`, input).then((r) => r.habit),
    remove: (id: number) => request<void>('DELETE', `/habits/${id}`),
    log: (id: number, date: IsoDate) =>
      request<{ habit: HabitSummaryDto }>('PUT', `/habits/${id}/logs/${date}`).then((r) => r.habit),
    unlog: (id: number, date: IsoDate) =>
      request<{ habit: HabitSummaryDto }>('DELETE', `/habits/${id}/logs/${date}`).then(
        (r) => r.habit,
      ),
  },
  goals: {
    list: () => request<{ goals: GoalDto[] }>('GET', '/goals').then((r) => r.goals),
    create: (input: CreateGoalInput) =>
      request<{ goal: GoalDto }>('POST', '/goals', input).then((r) => r.goal),
    update: (id: number, input: UpdateGoalInput) =>
      request<{ goal: GoalDto }>('PATCH', `/goals/${id}`, input).then((r) => r.goal),
    remove: (id: number) => request<void>('DELETE', `/goals/${id}`),
  },
}

/** Readable message for any thrown value, for load errors and toasts. */
export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.'
