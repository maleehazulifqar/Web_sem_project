import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { formatPrice } from '../../lib/format'
import { addDays, karachiDateOf, karachiNow } from '../../lib/shopHours'
import { downloadCsv, toCsv } from '../../lib/csv'
import { useFetch } from '../../hooks/useFetch'
import { reportService } from '../../services/reportService'
import { orderService } from '../../services/orderService'

const CSV_COLUMNS = [
  { label: 'Order #', key: 'id' },
  { label: 'Created (PKT date)', value: (o) => karachiDateOf(o.createdAt) },
  { label: 'Customer', key: 'customerName' },
  { label: 'Phone', key: 'phone' },
  { label: 'Type', key: 'type' },
  { label: 'Items', value: (o) => o.items.map((i) => `${i.qty}x ${i.name}`).join('; ') },
  { label: 'Custom cake', value: (o) => (o.type === 'custom' ? `${o.flavor} ${o.size}` : '') },
  { label: 'Total (Rs.)', key: 'total' },
  { label: 'Status', key: 'status' },
  { label: 'Pickup date', key: 'pickupDate' },
  { label: 'Pickup time', key: 'pickupTime' },
  { label: 'Note', key: 'message' },
]

export default function ReportsPanel() {
  const today = karachiNow().date
  const [range, setRange] = useState({ from: today, to: today, preset: 'today' })
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  const report = useFetch(() => reportService.summary(range.from, range.to), [range.from, range.to])

  const presets = useMemo(
    () => [
      { key: 'today', label: 'Today', from: today, to: today },
      { key: 'week', label: 'Last 7 days', from: addDays(today, -6), to: today },
      { key: 'month', label: 'This month', from: `${today.slice(0, 8)}01`, to: today },
    ],
    [today],
  )

  const choose = (p) => setRange({ from: p.from, to: p.to, preset: p.key })

  const exportOrders = async () => {
    setExporting(true)
    setExportError('')
    try {
      const all = await orderService.list()
      const inRange = all.filter((o) => {
        const d = karachiDateOf(o.createdAt)
        return d >= range.from && d <= range.to
      })
      downloadCsv(`sugar-cloud-orders-${range.from}-to-${range.to}.csv`, toCsv(inRange, CSV_COLUMNS))
    } catch (err) {
      setExportError(err.message)
    } finally {
      setExporting(false)
    }
  }

  const data = report.data

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((p) => (
          <button
            key={p.key}
            onClick={() => choose(p)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              range.preset === p.key ? 'bg-crimson text-white' : 'bg-white text-espresso hover:bg-strawberry/30'
            }`}
          >
            {p.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-espresso/60">
          {range.from} → {range.to} (Pakistan time, by order date)
        </span>
      </div>

      {report.loading && <p className="font-bold text-espresso/60">Calculating…</p>}
      {report.error && <p className="rounded-2xl bg-strawberry/30 p-4 font-bold text-crimson">{report.error}</p>}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <Kpi label="Revenue" value={formatPrice(data.revenue)} />
            <Kpi label="Orders" value={data.orders} />
            <Kpi label="Cart orders" value={data.cart_orders} />
            <Kpi label="Custom cakes" value={data.custom_orders} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl bg-white p-6 shadow-soft">
              <h3 className="mb-3 font-display text-xl font-bold text-crimson">Best sellers</h3>
              {data.best_sellers.length === 0 ? (
                <p className="text-sm text-espresso/60">No cart sales in this range.</p>
              ) : (
                <ol className="space-y-2">
                  {data.best_sellers.map((b, i) => (
                    <li key={b.name} className="flex justify-between gap-3 rounded-2xl bg-cream px-4 py-2 text-sm">
                      <span><b>{i + 1}.</b> {b.name}</span>
                      <span className="shrink-0 font-bold">{b.qty} sold · {formatPrice(b.revenue)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-soft">
              <h3 className="mb-3 font-display text-xl font-bold text-crimson">By status</h3>
              {Object.keys(data.by_status).length === 0 ? (
                <p className="text-sm text-espresso/60">No orders in this range.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {Object.entries(data.by_status).map(([status, count]) => (
                    <li key={status} className="flex justify-between rounded-2xl bg-cream px-4 py-2">
                      <span>{status}</span><b>{count}</b>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-6 shadow-soft">
        <div className="mr-auto">
          <p className="font-bold">Export orders to Excel (CSV)</p>
          <p className="text-xs text-espresso/60">Includes every order in the selected range, with items and notes.</p>
        </div>
        <button onClick={exportOrders} disabled={exporting} className="flex items-center gap-2 rounded-full bg-espresso px-5 py-3 font-bold text-white transition hover:scale-105 disabled:opacity-60">
          <Download className="h-4 w-4" /> {exporting ? 'Preparing…' : 'Download CSV'}
        </button>
        {exportError && <p className="w-full text-sm font-bold text-crimson">{exportError}</p>}
      </div>
    </section>
  )
}

function Kpi({ label, value }) {
  return (
    <div className="rounded-3xl bg-white p-5 shadow-soft">
      <p className="text-3xl font-extrabold">{value}</p>
      <p className="text-sm text-espresso/60">{label}</p>
    </div>
  )
}
