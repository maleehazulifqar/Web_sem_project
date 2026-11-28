/** Filters the kitchen list. Dates compare the pickup date ('YYYY-MM-DD'). */
export function filterOrders(orders, { query = '', status = 'All', from = '', to = '' }) {
  const term = query.trim().toLowerCase()
  return orders.filter((o) => {
    if (status !== 'All' && o.status !== status) return false
    if (term && !(o.customerName.toLowerCase().includes(term) || (o.phone || '').includes(term))) return false
    if (from && o.pickupDate < from) return false
    if (to && o.pickupDate > to) return false
    return true
  })
}
