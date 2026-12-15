import { useState } from 'react'
import { Eye, BadgeCheck } from 'lucide-react'
import { formatPrice } from '../../lib/format'
import { mediaService } from '../../services/mediaService'
import { orderService } from '../../services/orderService'
import { SCREENSHOT_METHODS } from '../../config/payment'

const PAYMENT_LABEL = { unpaid: 'Cash to collect', awaiting_online: 'Waiting for screenshot check', paid: 'Paid' }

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

/** Easypaisa payments to check, and custom cake pictures from customers. */
export default function PaymentsPanel({ orders, onPaid }) {
  const [busy, setBusy] = useState(0)
  const [error, setError] = useState('')
  const list = orders.filter((o) => SCREENSHOT_METHODS.includes(o.paymentMethod) || (o.referenceImages ?? []).length > 0)

  const markPaid = async (o) => {
    setBusy(o.id)
    setError('')
    try {
      await orderService.setPaymentStatus(o.id, 'paid')
      onPaid(o.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(0)
    }
  }

  if (list.length === 0) {
    return <p className="rounded-3xl bg-white p-8 text-center text-espresso/60 shadow-soft">No Easypaisa payments or cake pictures yet.</p>
  }

  return (
    <section className="space-y-4">
      {error && <p className="rounded-2xl bg-strawberry/30 p-3 font-bold text-crimson">{error}</p>}
      {list.map((o) => (
        <article key={o.id} className="rounded-3xl bg-white p-5 shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold">Order #{o.id} · {o.customerName}</p>
              <p className="text-sm text-espresso/70">{o.phone} · {o.type === 'custom' ? 'Custom cake' : `${formatPrice(o.total)}`}</p>
              <p className="mt-1 text-xs font-bold text-crimson">{PAYMENT_LABEL[o.paymentStatus] ?? o.paymentStatus}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {o.paymentProof && (
                <button onClick={() => openPrivate('payment-proofs', o.paymentProof, setError)} className="flex items-center gap-1 rounded-full bg-cream px-4 py-2 text-sm font-bold text-espresso hover:bg-strawberry/40">
                  <Eye className="h-4 w-4" /> View screenshot
                </button>
              )}
              {SCREENSHOT_METHODS.includes(o.paymentMethod) && o.paymentStatus !== 'paid' && (
                <button onClick={() => markPaid(o)} disabled={busy === o.id || !o.paymentProof} className="flex items-center gap-1 rounded-full bg-lime px-4 py-2 text-sm font-bold text-limeink disabled:opacity-50">
                  <BadgeCheck className="h-4 w-4" /> {busy === o.id ? 'Saving…' : 'Mark as paid'}
                </button>
              )}
            </div>
          </div>
          {(o.referenceImages ?? []).length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-bold">Cake reference pictures</p>
              <div className="flex flex-wrap gap-2">
                {o.referenceImages.map((path, i) => (
                  <button key={path} onClick={() => openPrivate('cake-references', path, setError)} className="rounded-full bg-cream px-4 py-2 text-sm font-bold hover:bg-strawberry/40">
                    Picture {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </article>
      ))}
    </section>
  )
}
