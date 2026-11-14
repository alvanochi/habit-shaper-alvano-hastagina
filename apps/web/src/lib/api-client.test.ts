import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, api, request } from './api-client.ts'

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/** A fresh Response per call: a body can only be read once. */
const mockFetch = (response: (() => Response) | Error) => {
  const fn = vi.fn(async () => {
    if (response instanceof Error) throw response
    return response()
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('request', () => {
  it('calls the same-origin API with the time zone header and a JSON body', async () => {
    const fetchMock = mockFetch(() => jsonResponse(201, { habit: { id: 1 } }))
    await request('POST', '/habits', { name: 'Read' })

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/habits')
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('same-origin')
    expect(init.body).toBe('{"name":"Read"}')
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
  })

  it('sends no body or content type for GET', async () => {
    const fetchMock = mockFetch(() => jsonResponse(200, { habits: [] }))
    await request('GET', '/habits')
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.body).toBeUndefined()
    expect(init.headers).not.toHaveProperty('Content-Type')
  })

  it('resolves 204 responses to undefined', async () => {
    mockFetch(() => new Response(null, { status: 204 }))
    await expect(request('DELETE', '/habits/1')).resolves.toBeUndefined()
  })

  it('turns the API error body into an ApiError with field details', async () => {
    mockFetch(() =>
      jsonResponse(422, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Some fields are invalid.',
          details: { name: ['Give the habit a name.'] },
        },
      }),
    )
    const error = await request('POST', '/habits', {}).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Some fields are invalid.',
      details: { name: ['Give the habit a name.'] },
    })
  })

  it('handles non-JSON failures and network errors', async () => {
    mockFetch(() => new Response('<html>Bad Gateway</html>', { status: 502 }))
    await expect(request('GET', '/habits')).rejects.toMatchObject({
      status: 502,
      code: 'UNKNOWN_ERROR',
    })

    mockFetch(new TypeError('Failed to fetch'))
    await expect(request('GET', '/habits')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    })
  })
})

describe('api endpoints', () => {
  it('unwraps the resource from the response envelope', async () => {
    mockFetch(() => jsonResponse(200, { user: { id: 7, email: 'a@b.co', createdAt: 'x' } }))
    await expect(api.auth.me()).resolves.toEqual({ id: 7, email: 'a@b.co', createdAt: 'x' })
  })

  it('builds log URLs and the optional weeks query', async () => {
    const fetchMock = mockFetch(() => jsonResponse(200, { habit: {} }))
    await api.habits.log(3, '2026-11-13')
    await api.habits.get(3, 4)
    await api.habits.get(3)
    const urls = fetchMock.mock.calls.map((call) => (call as unknown as [string])[0])
    expect(urls).toEqual([
      '/api/habits/3/logs/2026-11-13',
      '/api/habits/3?weeks=4',
      '/api/habits/3',
    ])
  })
})
