import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useCart } from '../../hooks/useCart'
import { formatPrice } from '../../lib/format'

export default function CartSidebar({ onCheckout, closedReason = '' }) {
  const { items, total, count, changeQty, removeItem, cartOpen, setCartOpen } = useCart()

  return (
    <>
      {cartOpen && <div className="fixed inset-0 z-40 bg-espresso/40 lg:hidden" onClick={() => setCartOpen(false)} />}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-white p-5 shadow-2xl transition-transform duration-300
          ${cartOpen ? 'translate-x-0' : 'translate-x-full'}
          lg:sticky lg:top-24 lg:z-auto lg:h-[calc(100vh-8rem)] lg:max-w-none lg:translate-x-0 lg:rounded-3xl lg:shadow-soft`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-crimson">
            <ShoppingBag className="h-6 w-6" /> Your Cart
            <span className="rounded-full bg-lime px-2 py-0.5 text-xs font-bold text-limeink">{count}</span>
          </h2>
          <button onClick={() => setCartOpen(false)} aria-label="Close cart" className="rounded-full p-2 hover:bg-strawberry/30 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-espresso/60">
              <span className="text-5xl">🧁</span>
              <p className="font-bold">Your cart is empty</p>
              <p className="text-sm">Add something sweet!</p>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 rounded-2xl bg-cream p-3">
                <img src={item.image} alt="" className="h-14 w-14 rounded-xl bg-strawberry object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{item.name}</p>
                  <p className="text-sm font-bold text-crimson">{formatPrice(item.price * item.qty)}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <button aria-label="Decrease quantity" onClick={() => changeQty(item.id, -1)} className="rounded-full bg-white p-1 shadow transition hover:bg-strawberry/40">
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-sm font-bold">{item.qty}</span>
                    <button aria-label="Increase quantity" onClick={() => changeQty(item.id, 1)} className="rounded-full bg-white p-1 shadow transition hover:bg-strawberry/40">
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <button aria-label={`Remove ${item.name}`} onClick={() => removeItem(item.id)} className="rounded-full p-2 text-crimson transition hover:bg-strawberry/40">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 border-t border-strawberry/40 pt-4">
          <div className="mb-3 flex justify-between text-lg font-extrabold">
            <span>Total</span>
            <span className="text-crimson">{formatPrice(total)}</span>
          </div>
          {closedReason && <p className="mb-3 rounded-2xl bg-strawberry/30 p-3 text-center text-sm font-bold text-crimson">{closedReason}</p>}
          <button
            onClick={onCheckout}
            disabled={items.length === 0 || !!closedReason}
            className="w-full rounded-full bg-crimson py-3 font-bold text-white shadow-soft transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none disabled:hover:scale-100"
          >
            Place Order
          </button>
        </div>
      </aside>
    </>
  )
}
