import { env } from '../config/env'

/** Error with a user-friendly message and the HTTP status code. */
export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const TIMEOUT_MS = 10_000

const parseBody = (text) => {
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

const messageFrom = (data, status) => {
  if (data && typeof data === 'object') {
    const msg = data.msg || data.message || data.error_description || data.error
    if (msg) return msg
  }
  if (status === 401 || status === 403) return 'You do not have permission to do that.'
  return `Request failed (${status}).`
}

/**
 * Thin wrapper around fetch for the Supabase REST (PostgREST) and Auth endpoints.
 * - GET / POST / PATCH / DELETE with JSON bodies
 * - sends the anon key on every call; adds the user's access token when given
 * - aborts requests that hang longer than TIMEOUT_MS
 */
export async function http(path, { method = 'GET', body, token, prefer, headers = {} } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${env.supabaseUrl}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        apikey: env.supabaseKey,
        Authorization: `Bearer ${token || env.supabaseKey}`,
        'Content-Type': 'application/json',
        ...(prefer ? { Prefer: prefer } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const data = parseBody(await res.text())
    if (!res.ok) throw new ApiError(messageFrom(data, res.status), res.status)
    return data
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (err.name === 'AbortError') throw new ApiError('The server took too long to respond. Please try again.', 408)
    throw new ApiError('Network error. Check your internet connection.')
  } finally {
    clearTimeout(timer)
  }
}
