import { NAYAPAY } from './payment'
export const CATEGORIES = ['Cakes', 'Cupcakes', 'Cookies', 'Donuts', 'Brownies', 'Pastries']
export const SHOP_FILTERS = ['All', ...CATEGORIES]
export const CUSTOMIZABLE_CATEGORIES = ['Cakes', 'Cupcakes']

export const BOX_SIZES = [4, 6, 12]
export const PICKUP_SLOTS = ['10am – 12pm', '12pm – 2pm', '2pm – 4pm', '4pm – 6pm']

export const CAKE_FLAVORS = ['Vanilla', 'Chocolate', 'Strawberry', 'Red Velvet', 'Butterscotch', 'Lemon']
export const CAKE_SIZES = ['1 lb', '2 lb', '3 lb', '5 lb']
export const MAX_FROSTING_LENGTH = 40

export const ORDER_STATUSES = ['Pending', 'Baking', 'Ready', 'Out for Delivery', 'Delivered']
/** The tracker shows only the steps that apply: pickup orders skip "Out for Delivery". */
export const STATUS_FLOW = {
  pickup: ['Pending', 'Baking', 'Ready', 'Delivered'],
  delivery: ['Pending', 'Baking', 'Ready', 'Out for Delivery', 'Delivered'],
}
export const STATUS_LABEL = { Delivered: 'Delivered', 'Out for Delivery': 'On the way' }

export const FULFILMENT = ['pickup', 'delivery']

/*
 * Payment methods. Only cash is live. Easypaisa and JazzCash can be chosen, the order is placed and
 * reaches the baker, but NO money is taken online yet. When the integration is ready, set `live: true`
 * and add the payment call in orderService.create / the checkout.
 */
export const PAYMENT_METHODS = [
  { key: 'cod', label: 'Cash', live: true, hint: 'Pay in cash when you receive your order.' },
  { key: 'easypaisa', label: 'Easypaisa', live: true, hint: 'Pay to our Easypaisa account, then upload the transaction screenshot. We verify it and confirm your order.' },
  { key: 'nayapay', label: 'NayaPay', live: !!NAYAPAY.number, hint: 'Pay to our NayaPay account, then upload the transaction screenshot. We verify it and confirm your order.' },
]
export const paymentLabel = (key, fulfilment) =>
  key === 'cod' ? (fulfilment === 'delivery' ? 'Cash on delivery' : 'Cash at pickup') : PAYMENT_METHODS.find((m) => m.key === key)?.label ?? key
export const PAYMENT_STATUS_LABEL = { unpaid: 'Cash to collect', awaiting_online: 'Awaiting online payment', paid: 'Paid' }

export const KITCHEN_COLUMNS = [
  { status: 'Pending', title: 'New', sub: 'Just landed', action: 'Start baking', next: 'Baking' },
  { status: 'Baking', title: 'Baking', sub: 'In the oven', action: 'Mark ready', next: 'Ready' },
  { status: 'Ready', title: 'Ready', sub: 'Boxed and sealed', action: 'Hand over', next: 'Delivered' },
  { status: 'Out for Delivery', title: 'On the way', sub: 'With the rider', action: 'Mark delivered', next: 'Delivered' },
  { status: 'Delivered', title: 'Done', sub: 'Picked up', action: null, next: null },
]
