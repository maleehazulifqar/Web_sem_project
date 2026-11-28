import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Hero from '../components/shop/Hero'
import Favourites from '../components/shop/Favourites'
import HowItWorks from '../components/shop/HowItWorks'
import BoxBuilder from '../components/shop/BoxBuilder'
import Menu from '../components/shop/Menu'
import CartSidebar from '../components/shop/CartSidebar'
import CheckoutModal from '../components/shop/CheckoutModal'
import Toast from '../components/common/Toast'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import { pastryService } from '../services/pastryService'
import { orderService } from '../services/orderService'

export default function Storefront() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { items, total, addItem, clear, setCartOpen } = useCart()
  const { toast, showToast } = useToast()
  const { data, loading, error } = useFetch(pastryService.list)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const pastries = data ?? []
  const featured = pastries.filter((p) => p.bestSeller && p.inStock).slice(0, 5)

  const addToCart = (pastry) => {
    if (!pastry.inStock) return
    addItem(pastry)
    showToast(`${pastry.name} added to cart 🧁`)
  }

  const addBox = (box) => {
    addItem(box)
    showToast('Box added to cart 📦')
  }

  const customize = (pastry) => navigate('/custom-order', { state: { pastry } })

  const placeOrder = async (form) => {
    await orderService.create({
      type: 'cart',
      email: user?.email ?? '',
      customerName: form.name.trim(),
      phone: form.phone,
      message: form.note.trim(),
      pickupDate: form.date,
      pickupTime: form.time,
      items: items.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
      total,
      status: 'Pending',
    })
    clear()
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <Hero />
      <Favourites pastries={featured} onAdd={addToCart} />
      <HowItWorks />
      <BoxBuilder pastries={pastries} onAddBox={addBox} />

      <section id="menu" className="scroll-mt-24">
        <div className="mb-5 text-center">
          <p className="text-xs font-extrabold tracking-[0.3em] text-crimson">THE MENU</p>
          <h2 className="font-display text-4xl font-extrabold md:text-5xl">Everything we bake</h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Menu
            pastries={pastries}
            loading={loading}
            error={error}
            onAddToCart={addToCart}
            onCustomize={customize}
          />
          <CartSidebar onCheckout={() => { setCartOpen(false); setCheckoutOpen(true) }} />
        </div>
      </section>

      {checkoutOpen && (
        <CheckoutModal items={items} total={total} onClose={() => setCheckoutOpen(false)} onSubmit={placeOrder} />
      )}
      <Toast toast={toast} />
    </main>
  )
}
