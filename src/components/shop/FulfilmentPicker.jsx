import { Bike, Store } from 'lucide-react'
import Field, { fieldClass } from '../common/Field'

/** Pickup or home delivery. Delivery asks for the full address and the area. */
export default function FulfilmentPicker({ form, errors, onChange, deliveryEnabled, deliveryFee, idPrefix = 'f' }) {
  const options = [
    { key: 'pickup', label: 'Pickup', sub: 'From our counter, free', icon: Store },
    { key: 'delivery', label: 'Delivery', sub: deliveryEnabled ? `To your door, Rs. ${deliveryFee}` : 'Not available now', icon: Bike, disabled: !deliveryEnabled },
  ]
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pickup or delivery">
        {options.map(({ key, label, sub, icon: Icon, disabled }) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            aria-pressed={form.fulfilment === key}
            onClick={() => onChange('fulfilment', key)}
            className={`rounded-2xl px-3 py-3 text-center transition disabled:cursor-not-allowed disabled:opacity-50 ${form.fulfilment === key ? 'bg-crimson text-white' : 'bg-cream hover:bg-strawberry/40'}`}
          >
            <Icon className="mx-auto h-5 w-5" />
            <span className="block font-bold">{label}</span>
            <span className="block text-xs opacity-80">{sub}</span>
          </button>
        ))}
      </div>
      {form.fulfilment === 'delivery' && (
        <div className="space-y-3">
          <Field id={`${idPrefix}-area`} error={errors.area}>
            <input id={`${idPrefix}-area`} value={form.area} maxLength={60} onChange={(e) => onChange('area', e.target.value)} placeholder="Area / locality (e.g. F-10, Islamabad)" aria-label="Area" className={fieldClass(errors.area)} />
          </Field>
          <Field id={`${idPrefix}-address`} error={errors.address}>
            <textarea id={`${idPrefix}-address`} rows={2} maxLength={250} value={form.address} onChange={(e) => onChange('address', e.target.value)} placeholder="Full address: house no., street, nearest landmark" aria-label="Delivery address" className={fieldClass(errors.address)} />
          </Field>
        </div>
      )}
    </div>
  )
}
