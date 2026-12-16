import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Clock3,
  MapPin,
  Package,
  RefreshCw,
  Search,
  UtensilsCrossed,
  XCircle,
  Bike,
  Bell,
} from 'lucide-react'

import { getAllOrders, updateOrderStatus } from '../service/orderService'
import { getErrorMessage } from '../service/api'
import { formatCurrency } from '../../utils/ordering'
import {
  formatOrderDate,
  formatOrderTime,
  statusMeta,
} from '../../utils/orderStatus'

const cardCls =
  'rounded-[22px] border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(28,20,99,0.07)]'

const FILTERS = [
  { value: 'all', label: 'Semua' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'confirmed', label: 'Dikonfirmasi' },
  { value: 'preparing', label: 'Diproses' },
  { value: 'ready', label: 'Siap' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

const NEXT_ACTION = {
  pending: { status: 'confirmed', label: 'Konfirmasi Pesanan', icon: CheckCircle2 },
  confirmed: { status: 'preparing', label: 'Mulai Proses', icon: ChefHat },
  preparing: { status: 'ready', label: 'Tandai Siap', icon: Bell },
  ready: { status: 'completed', label: 'Selesaikan', icon: Package },
}

function StatusBadge({ status }) {
  const meta = statusMeta(status)
  const Icon = meta.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${meta.className}`}
    >
      <Icon size={11} />
      {meta.label}
    </span>
  )
}

export default function OrderConfirmation() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const timerRef = useRef(null)

  async function loadOrders({ silent = false } = {}) {
    if (!silent) setLoading(true)
    setError('')

    try {
      const data = await getAllOrders()
      setOrders(data)
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()

    timerRef.current = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadOrders({ silent: true })
      }
    }, 15000)

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const stats = useMemo(() => {
    const count = (status) =>
      orders.filter((order) => order.status === status).length

    return [
      {
        label: 'Total Pesanan',
        value: orders.length,
        icon: ClipboardList,
        tone: 'bg-[#eef1ff] text-[#3d32a5]',
      },
      {
        label: 'Menunggu',
        value: count('pending'),
        icon: Clock3,
        tone: 'bg-amber-50 text-amber-700',
      },
      {
        label: 'Diproses',
        value: count('confirmed') + count('preparing'),
        icon: ChefHat,
        tone: 'bg-blue-50 text-blue-700',
      },
      {
        label: 'Siap Diambil',
        value: count('ready'),
        icon: Bell,
        tone: 'bg-indigo-50 text-indigo-700',
      },
    ]
  }, [orders])

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return orders.filter((order) => {
      const matchesFilter = filter === 'all' || order.status === filter
      const matchesSearch =
        !keyword ||
        String(order.id || '').toLowerCase().includes(keyword) ||
        String(order.member_name || '').toLowerCase().includes(keyword) ||
        String(order.table_number || '').toLowerCase().includes(keyword)

      return matchesFilter && matchesSearch
    })
  }, [orders, filter, search])

  async function handleUpdate(order, status) {
    setUpdatingId(order.id)

    try {
      await updateOrderStatus(order.id, status)
      await loadOrders({ silent: true })
      setNotice(`Pesanan ${order.id} diperbarui ke "${statusMeta(status).label}".`)
    } catch (updateError) {
      setError(getErrorMessage(updateError))
    } finally {
      setUpdatingId(null)
    }
  }

  async function handleCancel(order) {
    if (!window.confirm(`Batalkan pesanan ${order.id}?`)) return
    await handleUpdate(order, 'cancelled')
  }

  return (
    <div className="space-y-5">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${cardCls} flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7`}
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border-4 border-[#eef1ff] bg-[#e7eaff] text-[#3d32a5]">
            <ClipboardList size={23} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7774a8]">
              Pesanan Masuk
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#1d1d47]">
              Konfirmasi Pesanan
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-slate-500">
              Konfirmasi dan ubah status pesanan member. Status akan langsung
              terlihat di halaman Lacak Pesanan member.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadOrders()}
          disabled={loading}
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#3d32a5] px-4 text-xs font-bold text-white transition hover:bg-[#342a91] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </motion.section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`${cardCls} p-5`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold text-slate-500">
                  {stat.label}
                </p>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tone}`}
                >
                  <Icon size={18} />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-[#1d1d47]">
                {stat.value}
              </p>
            </motion.div>
          )
        })}
      </section>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700"
          >
            <CheckCircle2 size={15} />
            {notice}
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
          <XCircle size={15} />
          {error}
        </div>
      )}

      <section className={`${cardCls} p-4 sm:p-5`}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`rounded-lg px-3 py-2 text-[11px] font-bold transition sm:px-4 ${
                  filter === item.value
                    ? 'bg-[#3d32a5] text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:max-w-[280px]">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari ID, member, atau meja..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-xs outline-none transition focus:border-[#4f46c8] focus:bg-white"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        {loading ? (
          <div className={`${cardCls} px-5 py-14 text-center text-xs text-slate-400`}>
            Memuat pesanan...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ClipboardList size={25} />
            </div>
            <h3 className="mt-4 text-sm font-bold text-[#1d1d47]">
              Tidak ada pesanan
            </h3>
            <p className="mt-2 text-xs text-slate-400">
              Pesanan dari member akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {filteredOrders.map((order) => {
                const next = NEXT_ACTION[order.status]
                const NextIcon = next?.icon
                const isDineIn = order.order_type !== 'takeaway'
                const busy = updatingId === order.id

                return (
                  <motion.article
                    key={order.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className={`${cardCls} overflow-hidden`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                      <div className="min-w-0">
                        <p className="break-all text-[11px] font-bold text-[#1d1d47]">
                          {order.id}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {order.member_name || 'Member BIRONA'} ·{' '}
                          {formatOrderDate(order.created_at)}{' '}
                          {formatOrderTime(order.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={order.status} />
                    </div>

                    <div className="space-y-3 px-4 py-4 sm:px-5">
                      <div className="space-y-2">
                        {(order.items || []).map((item, index) => (
                          <div
                            key={`${item.menu_id}-${index}`}
                            className="flex items-center justify-between gap-3 text-[11px]"
                          >
                            <span className="text-slate-600">
                              {item.menu_name}{' '}
                              <span className="text-slate-400">
                                ×{item.qty}
                              </span>
                            </span>
                            <span className="font-semibold text-[#1d1d47]">
                              {formatCurrency(item.subtotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[10px]">
                        {order.table_number && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#c7c2f4]/15 px-2.5 py-1.5 font-semibold text-[#40369d]">
                            <MapPin size={12} />
                            Meja {order.table_number}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-600">
                          {isDineIn ? (
                            <UtensilsCrossed size={12} />
                          ) : (
                            <Bike size={12} />
                          )}
                          {isDineIn ? 'Dine In' : 'Take Away'}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-600">
                          {order.payment_method === 'qris' ? 'QRIS' : 'Cash'}
                        </span>
                      </div>

                      {order.notes && (
                        <p className="rounded-lg bg-amber-50 px-3 py-2 text-[10px] text-amber-700">
                          Catatan: {order.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                        <span className="text-[10px] font-semibold text-slate-400">
                          Total
                        </span>
                        <span className="text-sm font-extrabold text-[#1d1d47]">
                          {formatCurrency(order.total)}
                        </span>
                      </div>
                    </div>

                    {(next || ['pending', 'confirmed', 'preparing'].includes(order.status)) && (
                      <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
                        {next && (
                          <button
                            type="button"
                            onClick={() => handleUpdate(order, next.status)}
                            disabled={busy}
                            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#3d32a5] px-3 text-[10px] font-bold text-white transition hover:bg-[#342a91] disabled:opacity-50 sm:flex-none"
                          >
                            <NextIcon size={13} />
                            {busy ? 'Menyimpan...' : next.label}
                          </button>
                        )}

                        {['pending', 'confirmed', 'preparing'].includes(order.status) && (
                          <button
                            type="button"
                            onClick={() => handleCancel(order)}
                            disabled={busy}
                            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-red-100 px-3 text-[10px] font-bold text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            <XCircle size={13} />
                            Batalkan
                          </button>
                        )}
                      </div>
                    )}
                  </motion.article>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  )
}
