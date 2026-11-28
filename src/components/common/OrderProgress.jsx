import { Check } from 'lucide-react'
import { STATUS_FLOW, STATUS_LABEL } from '../../config/constants'

/** Tracker. Pickup: Pending → Baking → Ready → Delivered. Delivery adds "On the way" before Delivered. */
export default function OrderProgress({ status, fulfilment = 'pickup' }) {
  const flow = STATUS_FLOW[fulfilment] ?? STATUS_FLOW.pickup
  const step = flow.indexOf(status)
  return (
    <ol className="mt-5 flex items-center" aria-label={`Order status: ${status}`}>
      {flow.map((s, i) => (
        <li key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors duration-500 ${
                i <= step ? 'bg-lime text-limeink' : 'bg-cream text-espresso/40'
              }`}
            >
              {i <= step ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className="text-[11px] font-bold">{STATUS_LABEL[s] ?? s}</span>
          </div>
          {i < flow.length - 1 && (
            <span className={`mx-1 mb-5 h-1 flex-1 rounded transition-colors duration-500 ${i < step ? 'bg-lime' : 'bg-cream'}`} />
          )}
        </li>
      ))}
    </ol>
  )
}
