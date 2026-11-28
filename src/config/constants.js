export const CATEGORIES = ['Cakes', 'Cupcakes', 'Cookies', 'Donuts', 'Brownies', 'Pastries']
export const SHOP_FILTERS = ['All', ...CATEGORIES]
export const CUSTOMIZABLE_CATEGORIES = ['Cakes', 'Cupcakes']

export const BOX_SIZES = [4, 6, 12]
export const PICKUP_SLOTS = ['10am – 12pm', '12pm – 2pm', '2pm – 4pm', '4pm – 6pm']

export const CAKE_FLAVORS = ['Vanilla', 'Chocolate', 'Strawberry', 'Red Velvet', 'Butterscotch', 'Lemon']
export const CAKE_SIZES = ['1 lb', '2 lb', '3 lb', '5 lb']
export const MAX_FROSTING_LENGTH = 40

export const ORDER_STATUSES = ['Pending', 'Baking', 'Ready', 'Delivered']

export const KITCHEN_COLUMNS = [
  { status: 'Pending', title: 'New', sub: 'Just landed', action: 'Start baking', next: 'Baking' },
  { status: 'Baking', title: 'Baking', sub: 'In the oven', action: 'Mark ready', next: 'Ready' },
  { status: 'Ready', title: 'Ready', sub: 'Boxed and sealed', action: 'Hand over', next: 'Delivered' },
  { status: 'Delivered', title: 'Done', sub: 'Picked up', action: null, next: null },
]
