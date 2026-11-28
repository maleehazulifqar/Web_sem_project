import { http } from '../lib/http'
import { getAccessToken, getCurrentUserId } from './authService'
import { firstRow, fromOrderRow, toOrderRow } from './mappers'

const PATH = '/rest/v1/orders'

/*
 * Row Level Security decides what each caller sees:
 * - customers: only their own orders
 * - admin: every order
 * - guests: can place an order, but cannot read orders back
 */
export const orderService = {
  async list() {
    const rows = await http(`${PATH}?select=*&order=created_at.desc`, { token: await getAccessToken() })
    return rows.map(fromOrderRow)
  },

  async create(order) {
    await http(PATH, {
      method: 'POST',
      token: await getAccessToken(),
      body: toOrderRow({ ...order, userId: getCurrentUserId() }),
      prefer: 'return=minimal',
    })
  },

  async updateStatus(id, status) {
    const rows = await http(`${PATH}?id=eq.${id}`, {
      method: 'PATCH',
      token: await getAccessToken(),
      body: { status },
      prefer: 'return=representation',
    })
    firstRow(rows, 'This order could not be updated.')
  },

  /** Customers can cancel only while the order is still Pending. Admin can delete any order. */
  async remove(id) {
    const rows = await http(`${PATH}?id=eq.${id}`, {
      method: 'DELETE',
      token: await getAccessToken(),
      prefer: 'return=representation',
    })
    firstRow(rows, 'This order can no longer be cancelled.')
  },
}
