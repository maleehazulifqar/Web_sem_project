import { Clock } from 'lucide-react'

export default function ShopClosedBanner({ reason }) {
  if (!reason) return null
  return (
    <div role="status" className="mb-6 flex items-center gap-3 rounded-3xl bg-crimson p-5 text-white shadow-soft">
      <Clock className="h-6 w-6 shrink-0" />
      <p className="font-bold">
        {reason} You can still browse the menu and plan your order.
      </p>
    </div>
  )
}
