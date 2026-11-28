import { ORDER_STATUSES } from '../../config/constants'
import { fieldClass } from '../common/Field'

export const EMPTY_FILTERS = { query: '', status: 'All', from: '', to: '' }

/** Search by name or phone, status, and pickup-date range. Controlled by the parent. */
export default function OrderFilters({ value, onChange }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value })
  const active = JSON.stringify(value) !== JSON.stringify(EMPTY_FILTERS)

  return (
    <div className="mb-4 grid gap-3 rounded-3xl bg-white p-4 shadow-soft md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
      <input aria-label="Search by name or phone" value={value.query} onChange={set('query')} placeholder="Search name or phone…" className={fieldClass(false)} />
      <select aria-label="Status" value={value.status} onChange={set('status')} className={fieldClass(false)}>
        <option value="All">All statuses</option>
        {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <input aria-label="Pickup from" type="date" value={value.from} onChange={set('from')} className={fieldClass(false)} />
      <input aria-label="Pickup to" type="date" value={value.to} onChange={set('to')} className={fieldClass(false)} />
      <button
        type="button"
        disabled={!active}
        onClick={() => onChange(EMPTY_FILTERS)}
        className="rounded-full bg-strawberry/40 px-4 py-3 font-bold text-crimson disabled:opacity-40"
      >
        Clear
      </button>
    </div>
  )
}
