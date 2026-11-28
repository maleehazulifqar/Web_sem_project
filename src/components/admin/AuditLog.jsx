import { useFetch } from '../../hooks/useFetch'
import { profileService } from '../../services/profileService'
import { reportService } from '../../services/reportService'

const formatWhen = (iso) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(iso))

/** Who changed which order, from what status to what, and when (Pakistan time). */
export default function AuditLog() {
  const events = useFetch(reportService.auditLog)
  const names = useFetch(profileService.namesById)
  const rows = events.data ?? []

  return (
    <section className="overflow-hidden rounded-3xl bg-white p-6 shadow-soft">
      <h2 className="mb-1 font-display text-xl font-bold text-crimson">Audit log</h2>
      <p className="mb-4 text-xs text-espresso/60">Every status change and cancellation, newest first. Entries are kept even after an order is deleted.</p>

      {events.loading && <p className="py-6 text-center text-espresso/60">Loading…</p>}
      {events.error && <p className="rounded-2xl bg-strawberry/30 p-3 font-bold text-crimson">{events.error}</p>}
      {!events.loading && rows.length === 0 && <p className="py-6 text-center text-espresso/60">No changes recorded yet.</p>}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="text-xs uppercase text-espresso/50">
                <th className="pb-2">When (PKT)</th>
                <th className="pb-2">Order</th>
                <th className="pb-2">Change</th>
                <th className="pb-2">By</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="border-t border-strawberry/30">
                  <td className="py-2 text-espresso/70">{formatWhen(e.createdAt)}</td>
                  <td className="font-bold">#{e.orderId}</td>
                  <td>
                    {e.fromStatus ? `${e.fromStatus} → ${e.toStatus}` : `Created (${e.toStatus})`}
                  </td>
                  <td>{e.actorId ? (names.data?.[e.actorId] ?? 'Staff') : 'Customer / guest'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
