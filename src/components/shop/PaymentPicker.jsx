import { Banknote, Info, Smartphone } from 'lucide-react'
import { PAYMENT_METHODS, paymentLabel } from '../../config/constants'

const ICONS = { cod: Banknote, easypaisa: Smartphone, jazzcash: Smartphone }

/** Select the payment method. Cash works now; Easypaisa and JazzCash only record the choice (no money moves online yet). */
export default function PaymentPicker({ value, onChange, fulfilment, error }) {
  const chosen = PAYMENT_METHODS.find((m) => m.key === value)
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">Payment method</legend>
      <div className="space-y-2">
        {PAYMENT_METHODS.map((m) => {
          const Icon = ICONS[m.key]
          const on = value === m.key
          return (
            <button
              key={m.key}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(m.key)}
              className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${on ? 'bg-crimson text-white' : 'bg-cream hover:bg-strawberry/40'}`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="flex-1 font-bold">{paymentLabel(m.key, fulfilment)}</span>
              {!m.live && <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${on ? 'bg-white/25' : 'bg-strawberry/50 text-crimson'}`}>Coming soon</span>}
            </button>
          )
        })}
      </div>
      {chosen && (
        <p className="mt-2 flex gap-2 rounded-2xl bg-strawberry/30 p-3 text-xs">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-crimson" /> {chosen.hint}
        </p>
      )}
      {error && <p className="mt-1 text-sm font-bold text-crimson">{error}</p>}
    </fieldset>
  )
}
