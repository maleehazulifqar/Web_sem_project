import { ApiError } from '../lib/http'

/* Converts between database rows (snake_case) and app objects (camelCase). */

export const fromPastryRow = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  price: r.price,
  image: r.image,
  inStock: r.in_stock,
  stockQty: r.stock_qty,
  bestSeller: r.best_seller,
  description: r.description,
})

// Undefined fields are dropped by JSON.stringify, so partial updates only send what changed.
export const toPastryRow = (p) => ({
  name: p.name,
  category: p.category,
  price: p.price,
  image: p.image,
  in_stock: p.inStock,
  stock_qty: p.stockQty,
  best_seller: p.bestSeller,
  description: p.description,
})

export const fromOrderRow = (r) => ({
  id: r.id,
  userId: r.user_id,
  type: r.type,
  email: r.email,
  customerName: r.customer_name,
  phone: r.phone,
  flavor: r.flavor,
  size: r.size,
  message: r.message,
  pickupDate: r.pickup_date,
  pickupTime: r.pickup_time,
  items: r.items ?? [],
  total: r.total,
  status: r.status,
  trackingCode: r.tracking_code,
  createdAt: r.created_at,
  fulfilment: r.fulfilment ?? 'pickup',
  deliveryAddress: r.delivery_address ?? '',
  deliveryArea: r.delivery_area ?? '',
  deliveryFee: r.delivery_fee ?? 0,
  paymentMethod: r.payment_method ?? 'cod',
  paymentStatus: r.payment_status ?? 'unpaid',
  riderId: r.rider_id ?? null,
  paymentProof: r.payment_proof ?? null,
  deliveryLat: r.delivery_lat != null ? Number(r.delivery_lat) : null,
  deliveryLng: r.delivery_lng != null ? Number(r.delivery_lng) : null,
  referenceImages: r.reference_images ?? [],
  assignedAt: r.assigned_at ?? null,
  deliveredAt: r.delivered_at ?? null,
})

export const fromSettingsRow = (r) => ({
  acceptingOrders: r.accepting_orders,
  openTime: r.open_time,
  closeTime: r.close_time,
  closedDays: r.closed_days ?? [],
  deliveryEnabled: r.delivery_enabled ?? true,
  deliveryFee: r.delivery_fee ?? 0,
})

export const toSettingsRow = (s) => ({
  accepting_orders: s.acceptingOrders,
  open_time: s.openTime,
  close_time: s.closeTime,
  closed_days: s.closedDays,
  delivery_enabled: s.deliveryEnabled,
  delivery_fee: s.deliveryFee === '' ? 0 : Number(s.deliveryFee),
})

export const fromEventRow = (r) => ({
  id: r.id,
  orderId: r.order_id,
  actorId: r.actor_id,
  fromStatus: r.from_status,
  toStatus: r.to_status,
  createdAt: r.created_at,
})

/** PostgREST returns an empty array when Row Level Security hides or blocks the row. */
export const firstRow = (rows, message) => {
  if (!rows?.length) throw new ApiError(message, 403)
  return rows[0]
}
