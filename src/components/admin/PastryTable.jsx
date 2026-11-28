import { Pencil, Trash2 } from 'lucide-react'
import { formatPrice } from '../../lib/format'

export default function PastryTable({ pastries, onEdit, onToggleStock, onDelete }) {
  return (
    <section className="overflow-hidden rounded-3xl bg-white p-6 shadow-soft">
      <h2 className="mb-4 font-display text-xl font-bold text-crimson">Inventory</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead>
            <tr className="text-xs uppercase text-espresso/50">
              <th className="pb-2">Item</th>
              <th className="pb-2">Category</th>
              <th className="pb-2">Price</th>
              <th className="pb-2">Left</th>
              <th className="pb-2">Status</th>
              <th className="pb-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pastries.map((p) => (
              <tr key={p.id} className="border-t border-strawberry/30">
                <td className="py-3">
                  <div className="flex items-center gap-3">
                    <img src={p.image} alt="" className="h-10 w-10 rounded-xl bg-strawberry object-cover" />
                    <span className="font-bold">{p.name}</span>
                  </div>
                </td>
                <td>{p.category}</td>
                <td className="font-bold text-crimson">{formatPrice(p.price)}</td>
                <td className={p.stockQty <= 5 ? 'font-bold text-crimson' : ''}>{p.stockQty}</td>
                <td>
                  <button
                    onClick={() => onToggleStock(p)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition hover:scale-105 ${
                      p.inStock ? 'bg-lime text-limeink' : 'bg-gray-300 text-gray-600'
                    }`}
                  >
                    {p.inStock ? 'In Stock' : 'Sold Out'}
                  </button>
                </td>
                <td className="text-right">
                  <button onClick={() => onEdit(p)} aria-label={`Edit ${p.name}`} className="rounded-full p-2 transition hover:bg-strawberry/40"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => onDelete(p)} aria-label={`Delete ${p.name}`} className="rounded-full p-2 text-crimson transition hover:bg-strawberry/40"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
