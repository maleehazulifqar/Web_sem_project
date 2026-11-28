import { ApiError } from '../lib/http'

/* Converts between database rows (snake_case) and app objects (camelCase). */

export const fromPastryRow = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  price: r.price,
  image: r.image,
  inStock: r.in_stock,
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
  createdAt: r.created_at,
})

export const toOrderRow = (o) => ({
  user_id: o.userId ?? null,
  type: o.type,
  email: o.email ?? '',
  customer_name: o.customerName,
  phone: o.phone,
  flavor: o.flavor ?? '',
  size: o.size ?? '',
  message: o.message ?? '',
  pickup_date: o.pickupDate,
  pickup_time: o.pickupTime ?? '',
  items: o.items ?? [],
  total: o.total ?? 0,
  status: o.status ?? 'Pending',
})

/** PostgREST returns an empty array when Row Level Security hides or blocks the row. */
export const firstRow = (rows, message) => {
  if (!rows?.length) throw new ApiError(message, 403)
  return rows[0]
}
