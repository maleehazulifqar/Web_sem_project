import { Bike, CreditCard, MapPin, Store } from 'lucide-react'
import { PAYMENT_STATUS_LABEL, paymentLabel } from '../../config/constants'
import { formatPrice } from '../../lib/format'

/** How the order gets to the customer and how it is paid. Shared by My Orders and Track Order. */
export default function OrderInfo({ order: o, riderName = '' }) {
  const delivery = o.fulfilment === 'delivery'
  return (
    <div className="mt-3 space-y-1 rounded-2xl bg-cream p-3 text-xs text-espresso/80">
      <p className="flex items-start gap-2">
        {delivery ? <Bike className="mt-0.5 h-4 w-4 shrink-0 text-crimson" /> : <Store className="mt-0.5 h-4 w-4 shrink-0 text-crimson" />}
        <span>
          <b>{delivery ? 'Home delivery' : 'Pickup'}</b>
          {o.pickupDate && ` · ${o.pickupDate}`}{o.pickupTime && `, ${o.pickupTime}`}
        </span>
      </p>
      {delivery && (
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-crimson" />
          <span>{o.deliveryAddress}, {o.deliveryArea}{riderName && <> · Rider: <b>{riderName}</b></>}</span>
        </p>
      )}
      <p className="flex items-start gap-2">
        <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-crimson" />
        <span>
          {paymentLabel(o.paymentMethod, o.fulfilment)} · <b>{PAYMENT_STATUS_LABEL[o.paymentStatus]}</b>
          {delivery && o.deliveryFee > 0 && ` · includes ${formatPrice(o.deliveryFee)} delivery`}
        </span>
      </p>
    </div>
  )
}
