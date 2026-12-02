import { http } from '../lib/http'

export const trackingService = {
  /** Anyone with the tracking code can see the status. No name, phone or address is returned. */
  async track(code) {
    const d = await http('/rest/v1/rpc/track_order', { method: 'POST', body: { p_code: code.trim() } })
    return {
      trackingCode: d.tracking_code,
      status: d.status,
      type: d.type,
      fulfilment: d.fulfilment ?? 'pickup',
      pickupDate: d.pickup_date,
      pickupTime: d.pickup_time,
      total: d.total,
      deliveryFee: d.delivery_fee ?? 0,
      items: d.items ?? [],
      flavor: d.flavor,
      size: d.size,
      paymentMethod: d.payment_method,
      paymentStatus: d.payment_status,
      createdAt: d.created_at,
    }
  },
}
