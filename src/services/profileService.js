import { http } from '../lib/http'
import { getAccessToken } from './authService'

export const profileService = {
  /** Admin sees every profile (RLS). Returns { [userId]: fullName }, used to label audit entries. */
  async namesById() {
    const rows = await http('/rest/v1/profiles?select=id,full_name', { token: await getAccessToken() })
    return Object.fromEntries(rows.map((r) => [r.id, r.full_name || 'Staff']))
  },
}
