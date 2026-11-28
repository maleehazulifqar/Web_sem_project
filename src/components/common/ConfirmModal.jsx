import { useEffect } from 'react'

export default function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-espresso/50 p-4" onClick={onCancel}>
      <div className="pop-in w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display text-xl font-bold text-crimson">{title}</h3>
        <p className="mt-2 text-sm text-espresso/70">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-full px-4 py-2 text-sm font-bold hover:bg-strawberry/30">
            Keep it
          </button>
          <button onClick={onConfirm} className="rounded-full bg-crimson px-4 py-2 text-sm font-bold text-white hover:bg-crimson/90">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
