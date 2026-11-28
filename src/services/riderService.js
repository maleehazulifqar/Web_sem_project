import { http } from '../lib/http'
import { getAccessToken } from './authService'

/* Admin-only helpers for managing delivery riders. The server checks the caller is an admin. */
export const riderService = {
  /** [{ id, name, email, active }] where active = open deliveries. */
  async list() {
    return http('/rest/v1/rpc/list_riders', { method: 'POST', token: await getAccessToken(), body: {} })
  },
  async setRole(email, makeRider) {
    await http('/rest/v1/rpc/set_rider_role', {
      method: 'POST',
      token: await getAccessToken(),
      body: { p_email: email.trim(), p_make_rider: makeRider },
    })
  },
}
