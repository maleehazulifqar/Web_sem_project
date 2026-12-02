import { useEffect, useMemo, useRef, useState } from 'react'
import ConfirmModal from '../components/common/ConfirmModal'
import Toast from '../components/common/Toast'
import StatsRow from '../components/admin/StatsRow'
import PastryForm from '../components/admin/PastryForm'
import PastryTable from '../components/admin/PastryTable'
import KitchenBoard from '../components/admin/KitchenBoard'
import OrderFilters, { EMPTY_FILTERS } from '../components/admin/OrderFilters'
import ReportsPanel from '../components/admin/ReportsPanel'
import SettingsPanel from '../components/admin/SettingsPanel'
import AuditLog from '../components/admin/AuditLog'
import RidersPanel from '../components/admin/RidersPanel'
import PaymentsPanel from '../components/admin/PaymentsPanel'
import LiveBar from '../components/admin/LiveBar'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import { filterOrders } from '../lib/orderFilters'
import { enableSound, playNewOrderChime, requestNotifications, showOrderNotification } from '../lib/alerts'
import { watchOrders } from '../services/realtimeService'
import { uploadMenuImage } from '../services/storageService'
import { pastryService } from '../services/pastryService'
import { orderService } from '../services/orderService'
import { shopService } from '../services/shopService'
import { riderService } from '../services/riderService'

const TABS = [
  { key: 'payments', label: 'Payments' },
  { key: 'kitchen', label: 'Kitchen' },
  { key: 'menu', label: 'Menu' },
  { key: 'riders', label: 'Riders' },
  { key: 'reports', label: 'Reports' },
  { key: 'settings', label: 'Shop hours' },
  { key: 'audit', label: 'Audit log' },
]

export default function AdminDashboard() {
  const pastriesQuery = useFetch(pastryService.list)
  const ordersQuery = useFetch(orderService.list)
  const settingsQuery = useFetch(shopService.getSettings)
  const ridersQuery = useFetch(riderService.list)
  const { toast, showToast } = useToast()
  const [tab, setTab] = useState('kitchen')
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null) // { type: 'pastry' | 'order', item }
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [live, setLive] = useState('connecting')
  const [soundOn, setSoundOn] = useState(false)
  const wasDown = useRef(false)

  const pastries = pastriesQuery.data ?? []
  const orders = ordersQuery.data ?? []
  const visibleOrders = useMemo(() => filterOrders(orders, filters), [orders, filters])

  // Live feed of every order. A new order rings the chime, shows a notification, and appears at the top.
  useEffect(() => {
    return watchOrders({
      scope: 'all',
      onInsert: (order) => {
        ordersQuery.setData((list) => [order, ...(list ?? []).filter((o) => o.id !== order.id)])
        playNewOrderChime()
        showOrderNotification(`New ${order.fulfilment === 'delivery' ? 'delivery' : 'pickup'} order #${order.id}`, `${order.customerName} · Rs. ${order.total}`)
        showToast(`New order from ${order.customerName} 🧁`)
      },
      onUpdate: (order) => ordersQuery.setData((list) => (list ?? []).map((o) => (o.id === order.id ? order : o))),
      onDelete: (id) => ordersQuery.setData((list) => (list ?? []).filter((o) => o.id !== id)),
      onStatus: (s) => {
        if (s === 'SUBSCRIBED') {
          setLive('live')
          if (wasDown.current) ordersQuery.reload() // pick up anything missed while offline
          wasDown.current = false
        } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(s)) {
          wasDown.current = true
          setLive('offline')
        }
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const turnOnSound = async () => {
    if (enableSound()) {
      setSoundOn(true)
      playNewOrderChime()
    }
    await requestNotifications()
  }

  /** Runs a service call, shows a toast, and returns whether it worked. */
  const attempt = async (action, successMessage) => {
    try {
      const result = await action()
      if (successMessage) showToast(successMessage)
      return { ok: true, result }
    } catch (err) {
      showToast(err.message, 'error')
      return { ok: false }
    }
  }

  const savePastry = async ({ imageFile, ...payload }) => {
    const res = await attempt(async () => {
      const image = imageFile ? await uploadMenuImage(imageFile) : payload.image
      const data = { ...payload, image }
      return editing
        ? pastryService.update(editing.id, data)
        : pastryService.create({ ...data, description: 'Freshly baked at Sugar Cloud.' })
    }, editing ? 'Pastry updated ✏️' : 'New pastry added 🧁')
    if (!res.ok) return
    if (editing) pastriesQuery.setData((list) => list.map((p) => (p.id === editing.id ? res.result : p)))
    else pastriesQuery.setData((list) => [...list, res.result])
    setEditing(null)
  }

  const toggleStock = async (p) => {
    const res = await attempt(
      () => pastryService.update(p.id, { inStock: !p.inStock }),
      `${p.name} marked ${p.inStock ? 'sold out' : 'in stock'}`,
    )
    if (res.ok) pastriesQuery.setData((list) => list.map((x) => (x.id === p.id ? res.result : x)))
  }

  const advanceOrder = async (order, status) => {
    const res = await attempt(() => orderService.updateStatus(order.id, status), `Order #${order.id} → ${status}`)
    if (res.ok) ordersQuery.setData((list) => list.map((o) => (o.id === order.id ? { ...o, status, ...(status === 'Delivered' && o.paymentMethod === 'cod' ? { paymentStatus: 'paid' } : {}) } : o)))
  }

  const assignRider = async (order, riderId) => {
    const res = await attempt(() => orderService.assignRider(order.id, riderId), riderId ? `Order #${order.id} assigned. The rider has been notified 🛵` : `Order #${order.id} is unassigned`)
    if (res.ok) ordersQuery.setData((list) => list.map((o) => (o.id === order.id ? { ...o, riderId } : o)))
  }

  const markPaid = async (order) => {
    const res = await attempt(() => orderService.markPaid(order.id), `Order #${order.id} marked as paid`)
    if (res.ok) ordersQuery.setData((list) => list.map((o) => (o.id === order.id ? res.result : o)))
  }

  const setCustomPrice = async (order, price) => {
    const res = await attempt(() => orderService.setCustomPrice(order.id, price), `Price saved for order #${order.id}`)
    if (res.ok) ordersQuery.reload()
  }

  const saveSettings = async (form) => {
    const updated = await shopService.updateSettings(form) // errors are shown inside the panel
    settingsQuery.setData(updated)
    showToast('Shop hours saved 🕒')
  }

  const confirmDelete = async () => {
    const { type, item } = confirm
    setConfirm(null)
    if (type === 'pastry') {
      const res = await attempt(() => pastryService.remove(item.id), 'Pastry removed')
      if (res.ok) {
        pastriesQuery.setData((list) => list.filter((p) => p.id !== item.id))
        if (editing?.id === item.id) setEditing(null)
      }
    } else {
      const res = await attempt(() => orderService.remove(item.id), 'Order cancelled, stock returned')
      if (res.ok) ordersQuery.setData((list) => list.filter((o) => o.id !== item.id))
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-4xl font-extrabold text-crimson">Baker Dashboard</h1>
      <StatsRow pastries={pastries} orders={orders} />
      <LiveBar state={live} soundOn={soundOn} onEnableSound={turnOnSound} />

      <nav className="mt-8 flex flex-wrap gap-2" aria-label="Dashboard sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            aria-current={tab === t.key ? 'page' : undefined}
            className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
              tab === t.key ? 'bg-espresso text-white' : 'bg-white text-espresso shadow-soft hover:bg-strawberry/30'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === 'kitchen' && (
          <>
            <OrderFilters value={filters} onChange={setFilters} />
            <p className="mb-3 text-xs text-espresso/60">Showing {visibleOrders.length} of {orders.length} orders</p>
            <KitchenBoard
              orders={visibleOrders}
              onAdvance={advanceOrder}
              onCancel={(o) => setConfirm({ type: 'order', item: o })}
              riders={ridersQuery.data ?? []}
              onAssign={assignRider}
              onMarkPaid={markPaid}
              onSetPrice={setCustomPrice}
            />
          </>
        )}

        {tab === 'menu' && (
          <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
            <PastryForm key={editing?.id ?? 'new'} pastry={editing} onSave={savePastry} onCancel={() => setEditing(null)} />
            <PastryTable
              pastries={pastries}
              onEdit={(p) => {
                setEditing(p)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              onToggleStock={toggleStock}
              onDelete={(p) => setConfirm({ type: 'pastry', item: p })}
            />
          </div>
        )}

        {tab === 'riders' && <RidersPanel riders={ridersQuery.data ?? []} onChanged={ridersQuery.reload} />}

        {tab === 'payments' && <PaymentsPanel orders={orders} onPaid={(id) => ordersQuery.setData((list) => (list ?? []).map((o) => (o.id === id ? { ...o, paymentStatus: 'paid' } : o)))} />}
        {tab === 'reports' && <ReportsPanel />}

        {tab === 'settings' && (
          settingsQuery.data
            ? <SettingsPanel settings={settingsQuery.data} onSave={saveSettings} />
            : <p className="font-bold text-espresso/60">{settingsQuery.error ?? 'Loading shop settings…'}</p>
        )}

        {tab === 'audit' && <AuditLog />}
      </div>

      <ConfirmModal
        open={!!confirm}
        title={confirm?.type === 'pastry' ? 'Remove this pastry?' : 'Cancel this order?'}
        message={
          confirm?.type === 'pastry'
            ? `"${confirm.item.name}" will be removed from the menu.`
            : `Order #${confirm?.item.id} from ${confirm?.item.customerName} will be cancelled and its stock returned.`
        }
        confirmLabel={confirm?.type === 'pastry' ? 'Remove' : 'Cancel order'}
        onConfirm={confirmDelete}
        onCancel={() => setConfirm(null)}
      />
      <Toast toast={toast} />
    </main>
  )
}
