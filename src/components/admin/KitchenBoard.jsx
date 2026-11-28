import { KITCHEN_COLUMNS } from '../../config/constants'
import { formatPrice } from '../../lib/format'

export default function KitchenBoard({ orders, onAdvance, onCancel }) {
  return (
    <section className="mt-8">
      <h2 className="mb-4 font-display text-2xl font-bold text-crimson">Kitchen Board</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KITCHEN_COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col.status)
          return (
            <div key={col.status} className="rounded-3xl bg-white p-4 shadow-soft">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="font-bold">{col.title}</p>
                  <p className="text-xs text-espresso/50">{col.sub}</p>
                </div>
                <span className="rounded-full bg-lime px-2.5 py-0.5 text-xs font-bold text-limeink">{list.length}</span>
              </div>
              <div className="space-y-3">
                {list.length === 0 && <p className="py-4 text-center text-xs text-espresso/40">Nothing here</p>}
                {list.map((o) => (
                  <OrderTicket key={o.id} order={o} column={col} onAdvance={onAdvance} onCancel={onCancel} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function OrderTicket({ order: o, column, onAdvance, onCancel }) {
  return (
    <div className="pop-in rounded-2xl bg-cream p-3 text-sm">
      <div className="flex justify-between">
        <p className="font-bold">{o.customerName}</p>
        <span className="text-xs text-espresso/50">#{o.id}</span>
      </div>
      {o.phone && <p className="text-xs text-espresso/60">{o.phone}</p>}
      {o.type === 'custom' ? (
        <p className="mt-1">🎂 {o.flavor} · {o.size}{o.message && <i> “{o.message}”</i>}</p>
      ) : (
        <>
          <ul className="mt-1">{o.items.map((i) => <li key={i.id}>{i.qty} × {i.name}</li>)}</ul>
          <p className="mt-1 font-bold">{formatPrice(o.total)}</p>
        </>
      )}
      {o.pickupDate && (
        <p className="mt-1 text-xs font-bold text-crimson">Pickup {o.pickupDate}{o.pickupTime && `, ${o.pickupTime}`}</p>
      )}
      <div className="mt-2 flex gap-2">
        {column.next && (
          <button onClick={() => onAdvance(o, column.next)} className="flex-1 rounded-full bg-espresso px-3 py-1.5 text-xs font-bold text-white transition hover:scale-105">
            {column.action} →
          </button>
        )}
        <button onClick={() => onCancel(o)} className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-crimson hover:bg-strawberry/40">Cancel</button>
      </div>
    </div>
  )
}
