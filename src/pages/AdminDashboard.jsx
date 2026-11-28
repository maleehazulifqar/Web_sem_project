import { useState } from 'react'
import ConfirmModal from '../components/common/ConfirmModal'
import Toast from '../components/common/Toast'
import StatsRow from '../components/admin/StatsRow'
import PastryForm from '../components/admin/PastryForm'
import PastryTable from '../components/admin/PastryTable'
import KitchenBoard from '../components/admin/KitchenBoard'
import { useFetch } from '../hooks/useFetch'
import { useToast } from '../hooks/useToast'
import { pastryService } from '../services/pastryService'
import { orderService } from '../services/orderService'

export default function AdminDashboard() {
  const pastriesQuery = useFetch(pastryService.list)
  const ordersQuery = useFetch(orderService.list)
  const { toast, showToast } = useToast()
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null) // { type: 'pastry' | 'order', item }

  const pastries = pastriesQuery.data ?? []
  const orders = ordersQuery.data ?? []

  /** Runs a service call, shows a success or error toast, and returns whether it worked. */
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

  const savePastry = async (payload) => {
    const res = editing
      ? await attempt(() => pastryService.update(editing.id, payload), 'Pastry updated ✏️')
      : await attempt(() => pastryService.create({ ...payload, description: 'Freshly baked at Sugar Cloud.' }), 'New pastry added 🧁')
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
    if (res.ok) ordersQuery.setData((list) => list.map((o) => (o.id === order.id ? { ...o, status } : o)))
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
      const res = await attempt(() => orderService.remove(item.id), 'Order cancelled')
      if (res.ok) ordersQuery.setData((list) => list.filter((o) => o.id !== item.id))
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-4xl font-extrabold text-crimson">Baker Dashboard</h1>

      <StatsRow pastries={pastries} orders={orders} />

      <div className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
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

      <KitchenBoard
        orders={orders}
        onAdvance={advanceOrder}
        onCancel={(o) => setConfirm({ type: 'order', item: o })}
      />

      <ConfirmModal
        open={!!confirm}
        title={confirm?.type === 'pastry' ? 'Remove this pastry?' : 'Cancel this order?'}
        message={
          confirm?.type === 'pastry'
            ? `"${confirm.item.name}" will be removed from the menu.`
            : `Order #${confirm?.item.id} from ${confirm?.item.customerName} will be deleted.`
        }
        confirmLabel={confirm?.type === 'pastry' ? 'Remove' : 'Cancel order'}
        onConfirm={confirmDelete}
        onCancel={() => setConfirm(null)}
      />
      <Toast toast={toast} />
    </main>
  )
}
