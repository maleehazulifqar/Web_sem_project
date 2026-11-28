import { AlertCircle, CheckCircle2 } from 'lucide-react'

export default function Toast({ toast }) {
  if (!toast) return null
  const isError = toast.type === 'error'
  return (
    <div
      role="status"
      className={`pop-in fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm font-bold shadow-2xl ${
        isError ? 'bg-crimson text-white' : 'bg-lime text-limeink'
      }`}
    >
      {isError ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
      {toast.message}
    </div>
  )
}
