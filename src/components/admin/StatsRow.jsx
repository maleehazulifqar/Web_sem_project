import { CheckCircle2, ClipboardList, Package, X } from 'lucide-react'

export default function StatsRow({ pastries, orders }) {
  const stats = [
    { label: 'Menu items', value: pastries.length, icon: Package },
    { label: 'Sold out', value: pastries.filter((p) => !p.inStock).length, icon: X },
    { label: 'Active orders', value: orders.filter((o) => o.status !== 'Delivered').length, icon: ClipboardList },
    { label: 'Revenue (Rs.)', value: orders.reduce((sum, o) => sum + (o.total || 0), 0).toLocaleString(), icon: CheckCircle2 },
  ]

  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-4">
      {stats.map(({ label, value, icon: Icon }) => (
        <div key={label} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-soft">
          <div className="rounded-2xl bg-strawberry p-3 text-crimson"><Icon className="h-6 w-6" /></div>
          <div>
            <p className="text-3xl font-extrabold">{value}</p>
            <p className="text-sm text-espresso/60">{label}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
