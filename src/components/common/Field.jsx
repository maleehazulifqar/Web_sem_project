/** Shared input styling, so every form looks and behaves the same. */
export const fieldClass = (error) =>
  `w-full rounded-2xl border-2 bg-cream px-4 py-3 outline-none transition focus:border-strawberry ${
    error ? 'border-crimson' : 'border-transparent'
  }`

export default function Field({ id, label, error, children }) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-bold">
          {label}
        </label>
      )}
      {children}
      {error && <p className="mt-1 text-sm font-bold text-crimson">{error}</p>}
    </div>
  )
}
