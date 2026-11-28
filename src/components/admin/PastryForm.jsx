import { useState } from 'react'
import { CheckCircle2, Plus } from 'lucide-react'
import { CATEGORIES } from '../../config/constants'
import { validatePastry } from '../../lib/validators'
import Field, { fieldClass } from '../common/Field'

const EMPTY = { name: '', category: 'Cakes', price: '', image: '', inStock: true, bestSeller: false }

/**
 * Add or edit a pastry. Mount with key={pastry?.id ?? 'new'} so the form resets
 * whenever the selected item changes.
 */
export default function PastryForm({ pastry, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    pastry
      ? { name: pastry.name, category: pastry.category, price: String(pastry.price), image: pastry.image, inStock: pastry.inStock, bestSeller: pastry.bestSeller }
      : EMPTY,
  )
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const update = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const found = validatePastry(form)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    await onSave({
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price),
      image: form.image.trim(),
      inStock: form.inStock,
      bestSeller: form.bestSeller,
    })
    setSaving(false)
  }

  return (
    <form onSubmit={submit} noValidate className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-soft">
      <h2 className="font-display text-xl font-bold text-crimson">{pastry ? 'Edit pastry' : 'Add new pastry'}</h2>

      <Field id="p-name" error={errors.name}>
        <input id="p-name" name="name" value={form.name} onChange={update} placeholder="Name" className={fieldClass(errors.name)} />
      </Field>
      <Field id="p-category" error={errors.category}>
        <select id="p-category" name="category" value={form.category} onChange={update} className={fieldClass(errors.category)}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </Field>
      <Field id="p-price" error={errors.price}>
        <input id="p-price" name="price" type="number" min="1" value={form.price} onChange={update} placeholder="Price (Rs.)" className={fieldClass(errors.price)} />
      </Field>
      <Field id="p-image" error={errors.image}>
        <input id="p-image" name="image" value={form.image} onChange={update} placeholder="Image URL (https://…)" className={fieldClass(errors.image)} />
      </Field>

      <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-cream px-4 py-3 text-sm font-bold">
        In stock
        <input type="checkbox" name="inStock" checked={form.inStock} onChange={update} className="h-5 w-5 accent-[#BAD62C]" />
      </label>
      <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-cream px-4 py-3 text-sm font-bold">
        Best seller
        <input type="checkbox" name="bestSeller" checked={form.bestSeller} onChange={update} className="h-5 w-5 accent-[#CB0E31]" />
      </label>

      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="flex flex-1 items-center justify-center gap-1 rounded-full bg-crimson py-2.5 font-bold text-white transition hover:scale-[1.02] disabled:opacity-60">
          {pastry ? <CheckCircle2 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {saving ? 'Saving…' : pastry ? 'Save changes' : 'Add pastry'}
        </button>
        {pastry && (
          <button type="button" onClick={onCancel} className="rounded-full bg-strawberry/40 px-4 font-bold text-crimson">Cancel</button>
        )}
      </div>
    </form>
  )
}
