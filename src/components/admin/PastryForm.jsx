import { useState } from 'react'
import { CheckCircle2, ImagePlus, Plus } from 'lucide-react'
import { CATEGORIES } from '../../config/constants'
import { validatePastry } from '../../lib/validators'
import Field, { fieldClass } from '../common/Field'

const EMPTY = { name: '', category: 'Cakes', price: '', stockQty: '50', image: '', imageFile: null, inStock: true, bestSeller: false }

/**
 * Add or edit a pastry. Mount with key={pastry?.id ?? 'new'} so the form resets
 * whenever the selected item changes. onSave receives the payload, including imageFile when chosen.
 */
export default function PastryForm({ pastry, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    pastry
      ? {
          name: pastry.name,
          category: pastry.category,
          price: String(pastry.price),
          stockQty: String(pastry.stockQty),
          image: pastry.image,
          imageFile: null,
          inStock: pastry.inStock,
          bestSeller: pastry.bestSeller,
        }
      : EMPTY,
  )
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(pastry?.image ?? '')

  const update = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const pickFile = (e) => {
    const file = e.target.files?.[0] ?? null
    setForm((prev) => ({ ...prev, imageFile: file }))
    setErrors((prev) => ({ ...prev, image: undefined }))
    setPreview(file ? URL.createObjectURL(file) : form.image)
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
      stockQty: Number(form.stockQty),
      image: form.image.trim(),
      imageFile: form.imageFile,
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
      <div className="grid grid-cols-2 gap-3">
        <Field id="p-price" error={errors.price}>
          <input id="p-price" name="price" type="number" min="1" value={form.price} onChange={update} placeholder="Price (Rs.)" className={fieldClass(errors.price)} />
        </Field>
        <Field id="p-stock" error={errors.stockQty}>
          <input id="p-stock" name="stockQty" type="number" min="0" value={form.stockQty} onChange={update} placeholder="Stock qty" className={fieldClass(errors.stockQty)} />
        </Field>
      </div>

      <div>
        <p className="mb-1 text-sm font-bold">Photo</p>
        {preview && <img src={preview} alt="" className="mb-2 h-28 w-full rounded-2xl object-cover" />}
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-strawberry bg-cream px-4 py-3 text-sm font-bold text-crimson hover:bg-strawberry/20">
          <ImagePlus className="h-4 w-4" />
          {form.imageFile ? form.imageFile.name : 'Upload JPG, PNG or WebP (max 2 MB)'}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="sr-only" />
        </label>
        <p className="mb-1 mt-3 text-xs text-espresso/60">Or paste an image URL:</p>
        <Field id="p-image" error={errors.image}>
          <input id="p-image" name="image" value={form.image} onChange={update} placeholder="https://…" className={fieldClass(errors.image)} />
        </Field>
      </div>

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
