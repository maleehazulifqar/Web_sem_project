import { ImagePlus, X } from 'lucide-react'

const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024

/** Pick pictures from the phone or computer. Only JPG, PNG or WebP up to 5 MB are kept. */
export default function FilePicker({ label, hint, files, onChange, max = 1, multiple = false, error }) {
  const add = (e) => {
    const picked = Array.from(e.target.files ?? [])
    e.target.value = ''
    const valid = picked.filter((f) => TYPES.includes(f.type) && f.size <= MAX_BYTES)
    onChange([...files, ...valid].slice(0, max))
  }
  const remove = (i) => onChange(files.filter((_, idx) => idx !== i))

  return (
    <div>
      <p className="mb-1 text-sm font-bold">{label}</p>
      {hint && <p className="mb-2 text-xs text-espresso/60">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {files.map((f, i) => (
          <div key={`${f.name}-${i}`} className="relative">
            <img src={URL.createObjectURL(f)} alt="" className="h-20 w-20 rounded-xl object-cover" />
            <button type="button" onClick={() => remove(i)} aria-label={`Remove ${f.name}`} className="absolute -right-1 -top-1 rounded-full bg-crimson p-1 text-white">
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {files.length < max && (
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-strawberry bg-cream text-crimson hover:bg-strawberry/20">
            <ImagePlus className="h-5 w-5" />
            <span className="mt-1 text-[10px] font-bold">Add</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} onChange={add} className="sr-only" />
          </label>
        )}
      </div>
      {error && <p className="mt-1 text-sm font-bold text-crimson">{error}</p>}
    </div>
  )
}
