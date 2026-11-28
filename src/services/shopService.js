import { http } from '../lib/http'
import { getAccessToken } from './authService'
import { firstRow, fromSettingsRow, toSettingsRow } from './mappers'

const PATH = '/rest/v1/shop_settings'

export const shopService = {
  /** Public: customers need to know whether the shop is open. */
  async getSettings() {
    const rows = await http(`${PATH}?select=*&id=eq.1`)
    return fromSettingsRow(firstRow(rows, 'Shop settings are missing. Run migration_business.sql.'))
  },

  /** Public: remaining places per pickup slot for a date, e.g. { '10am – 12pm': 3, ... }. */
  async slotAvailability(date) {
    return http('/rest/v1/rpc/slot_availability', { method: 'POST', body: { p_date: date } })
  },

  /** Admin only (enforced by RLS). */
  async updateSettings(changes) {
    const rows = await http(`${PATH}?id=eq.1`, {
      method: 'PATCH',
      token: await getAccessToken(),
      body: toSettingsRow(changes),
      prefer: 'return=representation',
    })
    return fromSettingsRow(firstRow(rows, 'Only the baker can change shop settings.'))
  },
}
