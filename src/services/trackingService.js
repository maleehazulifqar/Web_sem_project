import { http } from '../lib/http'

export const trackingService = {
  /** Guests and customers: look up an order by its tracking code AND the phone used to order. */
  async track(code, phone) {
    const d = await http('/rest/v1/rpc/track_order', {
      method: 'POST',
      body: { p_code: code.trim(), p_phone: phone.trim() },
    })
    return {
      trackingCode: d.tracking_code,
      status: d.status,
      type: d.type,
      customerName: d.customer_name,
      pickupDate: d.pickup_date,
      pickupTime: d.pickup_time,
      total: d.total,
      items: d.items ?? [],
      flavor: d.flavor,
      size: d.size,
      createdAt: d.created_at,
      fulfilment: d.fulfilment ?? 'pickup',
      deliveryAddress: d.delivery_address ?? '',
      deliveryArea: d.delivery_area ?? '',
      deliveryFee: d.delivery_fee ?? 0,
      paymentMethod: d.payment_method ?? 'cod',
      paymentStatus: d.payment_status ?? 'unpaid',
      riderName: d.rider_name ?? '',
    }
  },
}
