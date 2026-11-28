import { env } from '../config/env'
import { getAccessToken, getCurrentUserId } from './authService'
import { fromOrderRow } from './mappers'

// The Realtime client is loaded only when a page needs it (keeps the storefront small).
let clientPromise = null
const getClient = () =>
  (clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(env.supabaseUrl, env.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }),
  ))

const RETRY_MS = 4000
const DOWN = ['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED']

/**
 * Live order changes. Row Level Security decides what arrives:
 *  - scope 'all'  (admin): every order
 *  - scope 'mine' (customer): only the signed-in customer's orders
 *  - scope 'rider': only the orders assigned to the signed-in rider
 * Reconnects by itself. After a reconnect `onStatus('SUBSCRIBED')` fires again, so the
 * caller can reload to pick up anything missed while offline.
 * Returns a stop() function.
 */
export function watchOrders({ scope, onInsert, onUpdate, onDelete, onStatus }) {
  let channel = null
  let client = null
  let stopped = false
  let retryTimer = null

  const connect = async () => {
    if (stopped) return
    client ??= await getClient()
    const token = await getAccessToken()
    if (token) client.realtime.setAuth(token)
    if (channel) client.removeChannel(channel)

    const filter = scope === 'mine' ? { filter: `user_id=eq.${getCurrentUserId()}` }
      : scope === 'rider' ? { filter: `rider_id=eq.${getCurrentUserId()}` } : {}
    channel = client
      .channel(`orders-${scope}-${Date.now()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders', ...filter }, (p) => onInsert(fromOrderRow(p.new)))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', ...filter }, (p) => onUpdate(fromOrderRow(p.new)))
      // Delete events carry only the id (Postgres sends no row data), so nothing private is exposed here.
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'orders' }, (p) => onDelete(p.old.id))
      .subscribe((status) => {
        onStatus?.(status)
        if (!stopped && DOWN.includes(status)) {
          clearTimeout(retryTimer)
          retryTimer = setTimeout(connect, RETRY_MS)
        }
      })
  }

  connect().catch(() => {
    retryTimer = setTimeout(connect, RETRY_MS)
  })

  return () => {
    stopped = true
    clearTimeout(retryTimer)
    if (client && channel) client.removeChannel(channel)
  }
}
