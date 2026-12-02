import { http } from '../lib/http'
import { getAccessToken, getCurrentUserId } from './authService'

/* The signed-in user manages their own account. Every call uses their session. */
export const accountService = {
  /** Display name only. The database lets a user change nothing else on their profile. */
  async updateName(name) {
    await http(`/rest/v1/profiles?id=eq.${getCurrentUserId()}`, {
      method: 'PATCH',
      token: await getAccessToken(),
      body: { full_name: name },
      prefer: 'return=minimal',
    })
  },

  /** Supabase emails a confirmation link to the new address. The login email changes after they click it. */
  async changeEmail(email) {
    await http('/auth/v1/user', { method: 'PUT', token: await getAccessToken(), body: { email } })
  },

  async changePassword(password) {
    await http('/auth/v1/user', { method: 'PUT', token: await getAccessToken(), body: { password } })
  },

  /** Owner only. Hands the admin role to another existing account and makes the caller a customer. */
  async transferOwnership(email) {
    await http('/rest/v1/rpc/transfer_admin', {
      method: 'POST',
      token: await getAccessToken(),
      body: { p_target_email: email },
    })
  },
}
