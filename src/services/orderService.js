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
        p_fulfilment: order.fulfilment ?? 'pickup',
        p_address: order.address ?? '',
        p_area: order.area ?? '',
        p_payment_method: order.paymentMethod ?? 'cod',
      },
    })
    return { id: res.id, trackingCode: res.tracking_code, total: res.total, deliveryFee: res.delivery_fee }
  },

  /** Owner saves the delivery pin. Only allowed for delivery orders that are still pending. */
  async setDeliveryLocation(orderId, lat, lng) {
    await http('/rest/v1/rpc/set_delivery_location', {
      method: 'POST',
      token: await getAccessToken(),
      body: { p_order_id: orderId, p_lat: lat, p_lng: lng },
    })
  },

  /** Owner attaches a payment screenshot and/or cake pictures. Only allowed while the order is pending. */
  async attachMedia(orderId, { paymentProof = null, references = null } = {}) {
    await http('/rest/v1/rpc/attach_order_media', {
      method: 'POST',
      token: await getAccessToken(),
      body: { p_order_id: orderId, p_payment_proof: paymentProof, p_references: references },
    })
  },

  /** Admin: mark an Easypaisa payment as received, after checking the screenshot. */
  async setPaymentStatus(orderId, status) {
    const rows = await http(`/rest/v1/orders?id=eq.${orderId}`, {
      method: 'PATCH',
      token: await getAccessToken(),
      body: { payment_status: status },
      prefer: 'return=representation',
    })
    if (!rows?.length) throw new Error('Only the baker can change payment status.')
  },

  /** Admin: give a delivery order to a rider (or pass null to take it back). Riders are notified live. */
  async assignRider(orderId, riderId) {
    await http('/rest/v1/rpc/assign_rider', {
      method: 'POST',
      token: await getAccessToken(),
      body: { p_order_id: orderId, p_rider_id: riderId },
    })
  },

  /** Admin: confirm that an Easypaisa / JazzCash payment was received outside the app. */
  async markPaid(id) {
    const rows = await http(`${PATH}?id=eq.${id}`, {
      method: 'PATCH',
      token: await getAccessToken(),
      body: { payment_status: 'paid' },
      prefer: 'return=representation',
    })
    return fromOrderRow(firstRow(rows, 'Only the baker can confirm a payment.'))
  },

  /** Admin: price of a custom cake. The delivery fee is added on the server. */
  async setCustomPrice(id, price) {
    await http('/rest/v1/rpc/set_custom_price', {
      method: 'POST',
      token: await getAccessToken(),
      body: { p_order_id: id, p_price: price },
    })
  },

  /** Rider: Ready → Out for Delivery → Delivered. The server checks the order belongs to this rider. */
  async riderUpdateStatus(id, status) {
    await http('/rest/v1/rpc/rider_update_status', {
      method: 'POST',
      token: await getAccessToken(),
      body: { p_order_id: id, p_status: status },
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
