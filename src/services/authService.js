import { http } from '../lib/http'
import { secureGet, secureRemove, secureSet } from '../lib/secureStorage'

/*
 * Real authentication through Supabase Auth: passwords are hashed on the server,
 * sessions are JWTs, and the access token is refreshed before it expires.
 */
const SESSION_KEY = 'session'
const REFRESH_MARGIN_MS = 60_000

let session = null // { access_token, refresh_token, expires_at, user_id, email }
let refreshing = null

const toSession = (data) => ({
  access_token: data.access_token,
  refresh_token: data.refresh_token,
  expires_at: data.expires_at ?? Math.floor(Date.now() / 1000) + data.expires_in,
  user_id: data.user.id,
  email: data.user.email,
})

async function saveSession(next) {
  session = next
  if (next) await secureSet(SESSION_KEY, next)
  else secureRemove(SESSION_KEY)
}

async function fetchProfile(userId, token) {
  const rows = await http(`/rest/v1/profiles?select=full_name,role&id=eq.${userId}`, { token })
  return rows[0] ?? { full_name: '', role: 'customer' }
}

const toUser = (s, profile) => ({
  id: s.user_id,
  email: s.email,
  name: profile.full_name || s.email,
  role: profile.role,
})

function refreshSession() {
  refreshing ??= (async () => {
    try {
      const data = await http('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: { refresh_token: session.refresh_token },
      })
      await saveSession(toSession(data))
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

/** Access token for the current user, refreshed when close to expiry. Null when signed out. */
export async function getAccessToken() {
  if (!session) return null
  if (session.expires_at * 1000 - Date.now() < REFRESH_MARGIN_MS) {
    try {
      await refreshSession()
    } catch {
      await saveSession(null)
      return null
    }
  }
  return session.access_token
}

export const getCurrentUserId = () => session?.user_id ?? null

/** Loads a saved (encrypted) session on app start. Returns the user or null. */
export async function restoreSession() {
  session = await secureGet(SESSION_KEY)
  if (!session) return null
  try {
    const token = await getAccessToken()
    if (!token) return null
    return toUser(session, await fetchProfile(session.user_id, token))
  } catch {
    await saveSession(null)
    return null
  }
}

export async function signIn(email, password) {
  const data = await http('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: { email, password },
  })
  await saveSession(toSession(data))
  return toUser(session, await fetchProfile(session.user_id, data.access_token))
}

/** Returns { user, needsConfirmation }. When email confirmation is on, no session is created yet. */
export async function signUp(email, password, fullName) {
  const data = await http('/auth/v1/signup', {
    method: 'POST',
    body: { email, password, data: { full_name: fullName } },
  })
  if (!data.access_token) return { user: null, needsConfirmation: true }
  await saveSession(toSession(data))
  return { user: toUser(session, await fetchProfile(session.user_id, data.access_token)), needsConfirmation: false }
}

export async function signOut() {
  if (session) {
    try {
      await http('/auth/v1/logout', { method: 'POST', token: session.access_token })
    } catch {
      /* the token may already be expired; signing out locally is enough */
    }
  }
  await saveSession(null)
}
