import { http } from '../lib/http'
import { getAccessToken } from './authService'
import { fromEventRow } from './mappers'

export const reportService = {
  /** Admin only. Totals and best sellers for orders created between two Pakistan-time dates. */
  async summary(from, to) {
    return http('/rest/v1/rpc/admin_report', {
      method: 'POST',
      token: await getAccessToken(),
      body: { p_from: from, p_to: to },
    })
  },

  /** Admin only. Latest status changes, newest first. */
  async auditLog(limit = 200) {
    const rows = await http(`/rest/v1/order_events?select=*&order=created_at.desc&limit=${limit}`, {
      token: await getAccessToken(),
    })
    return rows.map(fromEventRow)
  },
}
