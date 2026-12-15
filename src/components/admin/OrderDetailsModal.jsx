import { useEffect, useState } from 'react'
import { X, Eye } from 'lucide-react'
import { paymentLabel, PAYMENT_STATUS_LABEL } from '../../config/constants'
import { formatPrice } from '../../lib/format'
import { mediaService } from '../../services/mediaService'

/** Opens a private file in a new tab through a link that expires in 10 minutes. */
async function openPrivate(bucket, path, onError) {
  const tab = window.open('', '_blank')
  if (tab) tab.opener = null
  try {
    const url = await mediaService.signedUrl(bucket, path)
    if (tab) tab.location.href = url
  } catch (err) {
    if (tab) tab.close()
    onError(err.message)
  }
}

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-3 border-b border-strawberry/30 py-2 text-sm">
    <span className="text-espresso/60">{label}</span>
    <span className="text-right font-bold">{children}</span>
  </div>
)

/** Full order details. Opened only on purpose, so the board stays short and the customer's data is not shown by default. */
export default function OrderDetailsModal({ order: o, riders, onClose }) {
  const [error, setError] = useState('')
  const rider = riders.find((r) => r.id === o.riderId)
  const delivery = o.fulfilment === 'delivery'

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-espresso/60 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Order ${o.id} details`} className="pop-in max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-2xl font-bold text-crimson">Order #{o.id}</h3>
          <button onClick={onClose} aria-label="Close details" className="rounded-full p-1.5 hover:bg-strawberry/30"><X className="h-5 w-5" /></button>
        </div>

        <Row label="Customer">{o.customerName}</Row>
        <Row label="Phone">{o.phone ? <a href={`tel:${o.phone}`} className="text-crimson hover:underline">{o.phone}</a> : '—'}</Row>
        {o.email && <Row label="Email">{o.email}</Row>}
        <Row label="Type">{delivery ? 'Delivery' : 'Pickup'}{o.type === 'custom' ? ' · custom cake' : ''}</Row>
        <Row label={delivery ? 'Deliver on' : 'Pickup on'}>{o.pickupDate}{o.pickupTime && `, ${o.pickupTime}`}</Row>
        {delivery && <Row label="Address">{o.deliveryAddress}{o.deliveryArea && `, ${o.deliveryArea}`}</Row>}
        {delivery && o.deliveryLat != null && (
          <Row label="Pin"><a href={`https://www.google.com/maps?q=${o.deliveryLat},${o.deliveryLng}`} target="_blank" rel="noopener noreferrer" className="text-crimson hover:underline">Open on map</a></Row>
        )}
        {o.message && <Row label="Note">{o.message}</Row>}
        {o.type === 'custom' && <Row label="Cake">{o.flavor} · {o.size}</Row>}
        {delivery && rider && <Row label="Rider">{rider.name}</Row>}

        {o.items.length > 0 && (
          <div className="mt-3">
            <p className="mb-1 text-sm font-bold">Items</p>
            <ul className="space-y-1 text-sm">{o.items.map((i) => <li key={i.id ?? i.pastry_id}>{i.qty} × {i.name}</li>)}</ul>
          </div>
        )}

        <div className="mt-3">
          <Row label="Total">{o.total > 0 ? formatPrice(o.total) : 'Price not set'}</Row>
          {delivery && o.deliveryFee > 0 && <Row label="Delivery fee">{formatPrice(o.deliveryFee)}</Row>}
          <Row label="Payment">{paymentLabel(o.paymentMethod, o.fulfilment)} · {PAYMENT_STATUS_LABEL[o.paymentStatus]}</Row>
        </div>

        {(o.paymentProof || (o.referenceImages ?? []).length > 0) && (
          <div className="mt-4 space-y-2">
            {o.paymentProof && (
              <button onClick={() => openPrivate('payment-proofs', o.paymentProof, setError)} className="flex w-full items-center justify-center gap-2 rounded-full bg-cream px-4 py-2.5 text-sm font-bold hover:bg-strawberry/40">
                <Eye className="h-4 w-4" /> View payment screenshot
              </button>
            )}
            {(o.referenceImages ?? []).map((path, i) => (
              <button key={path} onClick={() => openPrivate('cake-references', path, setError)} className="flex w-full items-center justify-center gap-2 rounded-full bg-cream px-4 py-2.5 text-sm font-bold hover:bg-strawberry/40">
                <Eye className="h-4 w-4" /> View reference picture {i + 1}
              </button>
            ))}
          </div>
        )}
        {error && <p className="mt-3 rounded-2xl bg-strawberry/30 p-3 text-sm font-bold text-crimson">{error}</p>}
      </div>
    </div>
  )
}
