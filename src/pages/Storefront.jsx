import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Hero from '../components/shop/Hero'
import Favourites from '../components/shop/Favourites'
import HowItWorks from '../components/shop/HowItWorks'
import BoxBuilder from '../components/shop/BoxBuilder'
import Menu from '../components/shop/Menu'
import CartSidebar from '../components/shop/CartSidebar'
import CheckoutModal from '../components/shop/CheckoutModal'
import ShopClosedBanner from '../components/shop/ShopClosedBanner'
import Toast from '../components/common/Toast'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import { pastryService } from '../services/pastryService'
import { orderService } from '../services/orderService'
import { shopService } from '../services/shopService'
import { mediaService } from '../services/mediaService'
import { shopStatus } from '../lib/shopHours'

export default function Storefront() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { items, total, addItem, clear, setCartOpen } = useCart()
  const { toast, showToast } = useToast()
  const pastriesQuery = useFetch(pastryService.list)
  const settingsQuery = useFetch(shopService.getSettings)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const pastries = pastriesQuery.data ?? []
  const settings = settingsQuery.data
  const status = settings ? shopStatus(settings) : { open: true, reason: '' }
  const closedReason = status.open ? '' : status.reason
  const featured = pastries.filter((p) => p.bestSeller && p.inStock).slice(0, 5)

  const addToCart = (pastry) => {
    if (!pastry.inStock) return
    addItem(pastry)
    showToast(`${pastry.name} added to cart 🧁`)
  }

  const addBox = (lines) => {
    lines.forEach(({ pastry, qty }) => addItem(pastry, qty))
    showToast('Box added to cart 📦')
  }

  const customize = (pastry) => navigate('/custom-order', { state: { pastry } })

  // Price and stock are checked on the server; the total here is only a preview.
  const placeOrder = async (form) => {
    const result = await orderService.create({
      type: 'cart',
      email: user?.email ?? '',
      customerName: form.name.trim(),
      phone: form.phone,
      message: form.note.trim(),
      pickupDate: form.date,
      pickupTime: form.time,
      items: items.map(({ id, qty }) => ({ id, qty })),
      fulfilment: form.fulfilment,
      address: form.address.trim(),
      area: form.area.trim(),
      paymentMethod: form.payment,
    })
    // The order is saved first. If the screenshot upload fails, the order stays and the customer is told.
    let mediaError = ''
    if (form.location) {
      try {
        await orderService.setDeliveryLocation(result.id, form.location.lat, form.location.lng)
      } catch (err) {
        mediaError = `delivery pin not saved: ${err.message}`
      }
    }
    if (form.proof) {
      try {
        const path = await mediaService.uploadPrivate('payment-proofs', form.proof)
        await orderService.attachMedia(result.id, { paymentProof: path })
      } catch (err) {
        mediaError = err.message
      }
    }
    clear()
    return { ...result, mediaError }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <ShopClosedBanner reason={closedReason} />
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
            loading={pastriesQuery.loading}
            error={pastriesQuery.error}
            onAddToCart={addToCart}
            onCustomize={customize}
          />
          <CartSidebar
            closedReason={closedReason}
            onCheckout={() => { setCartOpen(false); setCheckoutOpen(true) }}
          />
        </div>
      </section>

      {checkoutOpen && (
        <CheckoutModal
          items={items}
          total={total}
          closedDays={settings?.closedDays ?? []}
          deliveryEnabled={settings?.deliveryEnabled ?? true}
          deliveryFee={settings?.deliveryFee ?? 0}
          onClose={() => setCheckoutOpen(false)}
          onSubmit={placeOrder}
        />
      )}
      <Toast toast={toast} />
    </main>
  )
}
