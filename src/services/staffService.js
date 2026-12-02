import { env } from '../config/env'
import { ApiError } from '../lib/http'
import { getAccessToken } from './authService'

/* Creates a rider account with a name, email and password. The server function checks the caller is the owner. */
export const staffService = {
  async createRider({ name, email, password }) {
    const res = await fetch(`${env.supabaseUrl}/functions/v1/create-staff`, {
      method: 'POST',
      headers: {
        apikey: env.supabaseKey,
        Authorization: `Bearer ${(await getAccessToken()) ?? env.supabaseKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new ApiError(data.error || `Could not create the rider (status ${res.status}).`, res.status)
    return data
  },
}
