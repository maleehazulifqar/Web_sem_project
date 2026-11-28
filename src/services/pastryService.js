import { http } from '../lib/http'
import { getAccessToken } from './authService'
import { firstRow, fromPastryRow, toPastryRow } from './mappers'

const PATH = '/rest/v1/pastries'
const REPRESENTATION = 'return=representation'

export const pastryService = {
  /** Public: anyone can read the menu. */
  async list() {
    const rows = await http(`${PATH}?select=*&order=id.asc`)
    return rows.map(fromPastryRow)
  },

  /** Admin only (enforced by RLS). */
  async create(pastry) {
    const rows = await http(PATH, {
      method: 'POST',
      token: await getAccessToken(),
      body: toPastryRow(pastry),
      prefer: REPRESENTATION,
    })
    return fromPastryRow(firstRow(rows, 'Only the baker can add menu items.'))
  },

  /** PostgREST updates use PATCH (partial update), the closest match to PUT. */
  async update(id, changes) {
    const rows = await http(`${PATH}?id=eq.${id}`, {
      method: 'PATCH',
      token: await getAccessToken(),
      body: toPastryRow(changes),
      prefer: REPRESENTATION,
    })
    return fromPastryRow(firstRow(rows, 'Only the baker can change menu items.'))
  },

  async remove(id) {
    const rows = await http(`${PATH}?id=eq.${id}`, {
      method: 'DELETE',
      token: await getAccessToken(),
      prefer: REPRESENTATION,
    })
    firstRow(rows, 'Only the baker can remove menu items.')
  },
}
