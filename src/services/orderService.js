import { http } from '../lib/http'
import { getAccessToken } from './authService'
import { firstRow, fromOrderRow } from './mappers'

const PATH = '/rest/v1/orders'

/*
 * Row Level Security decides what each caller sees:
 * - customers: only their own orders
 * - admin: every order
 * - guests: can place an order, but cannot read orders back
 *
 * Orders are created only through the place_order database function, which sets prices,
 * checks stock and shop hours, and reduces stock, all in one transaction.
 */
export const orderService = {
  async list() {
    const rows = await http(`${PATH}?select=*&order=created_at.desc`, { token: await getAccessToken() })
    return rows.map(fromOrderRow)
  },

  /** Returns { id, trackingCode }. Prices in `order.items` are ignored; the server uses its own. */
  async create(order) {
    const res = await http('/rest/v1/rpc/place_order', {
      method: 'POST',
      token: await getAccessToken(),
      body: {
        p_customer_name: order.customerName,
        p_phone: order.phone,
        p_email: order.email ?? '',
        p_pickup_date: order.pickupDate,
        p_pickup_time: order.pickupTime ?? '',
        p_message: order.message ?? '',
        p_items: (order.items ?? []).map((i) => ({ pastry_id: i.id, qty: i.qty })),
        p_type: order.type,
        p_flavor: order.flavor ?? '',
        p_size: order.size ?? '',
      },
    })
    return { id: res.id, trackingCode: res.tracking_code }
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

  /** Customers can cancel only while Pending. Admin can cancel any order. Stock is returned automatically. */
  async remove(id) {
    const rows = await http(`${PATH}?id=eq.${id}`, {
      method: 'DELETE',
      token: await getAccessToken(),
      prefer: 'return=representation',
    })
    firstRow(rows, 'This order can no longer be cancelled.')
  },
}
