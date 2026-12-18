import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  MapPin,
  Package,
  Radar,
  RefreshCw,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react'

import { cancelOrder, getMyOrders } from '../service/orderService'
import { getErrorMessage } from '../service/api'
import { formatCurrency } from '../../utils/ordering'
import {
  formatOrderDate,
  formatOrderTime,
  statusMeta,
} from '../../utils/orderStatus'

const STEPS = [
  { key: 'pending', label: 'Diterima' },
  { key: 'confirmed', label: 'Konfirmasi' },
  { key: 'preparing', label: 'Diproses' },
  { key: 'ready', label: 'Siap' },
  { key: 'completed', label: 'Selesai' },
]

const ACTIVE_STATUSES = ['pending', 'confirmed', 'preparing', 'ready']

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

function OrderStepper({ order }) {
  const cancelled = order.status === 'cancelled'
  const currentIndex = STEPS.findIndex((step) => step.key === order.status)

  if (cancelled) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-[10px] font-bold text-red-600">
        <XCircle size={14} />
        Pesanan dibatalkan
      </div>
    )
  }

  return (
    <div className="grid grid-cols-5 gap-1">
      {STEPS.map((step, index) => {
        const done = index < currentIndex
        const active = index === currentIndex

        return (
          <div key={step.key} className="flex flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              <div
                className={`h-0.5 flex-1 ${
                  index === 0
                    ? 'bg-transparent'
                    : index <= currentIndex
                      ? 'bg-[#40369d]'
                      : 'bg-slate-200'
                }`}
              />
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold transition ${
                  done
                    ? 'bg-[#40369d] text-white'
                    : active
                      ? 'bg-[#c7c2f4] text-[#1d1d47] ring-4 ring-[#c7c2f4]/30'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {done ? <Check size={12} /> : index + 1}
              </span>
              <div
                className={`h-0.5 flex-1 ${
                  index === STEPS.length - 1
                    ? 'bg-transparent'
                    : index < currentIndex
                      ? 'bg-[#40369d]'
                      : 'bg-slate-200'
                }`}
              />
            </div>
            <span
              className={`text-center text-[8px] font-semibold sm:text-[9px] ${
                active ? 'text-[#1d1d47]' : 'text-slate-400'
              }`}
            >
              {step.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function TrackingCard({ order, onCancel, cancelling }) {
  const isDineIn = order.order_type !== 'takeaway'

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <p className="break-all text-[11px] font-bold text-[#1d1d47]">
            {order.id}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <CalendarDays size={11} />
              {formatOrderDate(order.created_at)}
            </span>
            <span className="flex items-center gap-1">
              <Clock3 size={11} />
              {formatOrderTime(order.created_at)}
            </span>
          </div>
        </div>

        <StatusBadge status={order.status} />
      </div>

      <div className="space-y-4 px-4 py-4 sm:px-5">
        <OrderStepper order={order} />

        <div className="rounded-xl bg-slate-50 p-3">
          <div className="space-y-2">
            {(order.items || []).map((item, index) => (
              <div
                key={`${item.menu_id}-${index}`}
                className="flex items-center justify-between gap-3 text-[11px]"
              >
                <span className="text-slate-600">
                  {item.menu_name}{' '}
                  <span className="text-slate-400">×{item.qty}</span>
                </span>
                <span className="font-semibold text-[#1d1d47]">
                  {formatCurrency(item.subtotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-[10px] font-semibold text-slate-400">
              Total
            </span>
            <span className="text-sm font-extrabold text-[#1d1d47]">
              {formatCurrency(order.total)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
          {order.table_number && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#c7c2f4]/15 px-2.5 py-1.5 font-semibold text-[#40369d]">
              <MapPin size={12} />
              Meja {order.table_number}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold">
            {isDineIn ? <UtensilsCrossed size={12} /> : <Package size={12} />}
            {isDineIn ? 'Dine In' : 'Take Away'}
          </span>
        </div>
      </div>

      {order.status === 'pending' && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => onCancel(order)}
            disabled={cancelling === order.id}
            className="text-[10px] font-bold text-red-500 transition hover:text-red-600 disabled:opacity-50"
          >
            {cancelling === order.id
              ? 'Membatalkan...'
              : 'Batalkan Pesanan'}
          </button>
        </div>
      )}
    </motion.article>
  )
}

export default function MemberTracking() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(null)
  const timerRef = useRef(null)

  async function loadOrders({ silent = false } = {}) {
    if (!silent) setLoading(true)
    setError('')

    try {
      const data = await getMyOrders()
      setOrders(data)
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()

    // Status berubah dari halaman karyawan/manager, jadi data
    // disegarkan berkala agar lacakan selalu terbaru.
    timerRef.current = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadOrders({ silent: true })
      }
    }, 15000)

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
  }, [])

  const handleCancel = async (order) => {
    const confirmed = window.confirm(
      `Batalkan pesanan ${order.id}? Tindakan ini tidak bisa diurungkan.`
    )

    if (!confirmed) return

    setCancelling(order.id)

    try {
      await cancelOrder(order.id)
      await loadOrders({ silent: true })
    } catch (cancelError) {
      setError(getErrorMessage(cancelError))
    } finally {
      setCancelling(null)
    }
  }

  const sortedOrders = useMemo(() => {
    const rank = (order) => {
      if (ACTIVE_STATUSES.includes(order.status)) return 0
      if (order.status === 'cancelled') return 2
      return 1
    }

    return [...orders].sort((a, b) => {
      const diff = rank(a) - rank(b)
      if (diff !== 0) return diff
      return String(b.created_at).localeCompare(String(a.created_at))
    })
  }, [orders])

  const activeCount = orders.filter((order) =>
    ACTIVE_STATUSES.includes(order.status)
  ).length

  return (
    <div className="mx-auto w-full max-w-[980px] space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#40369d]">
            Live Order Tracking
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1d1d47] sm:text-3xl">
            Lacak Pesanan
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-500">
            Status pesananmu mengikuti akun member ini dan diperbarui oleh
            karyawan atau manager BIRONA.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-500">
            <Radar size={16} className="text-[#40369d]" />
            {activeCount} aktif
          </span>

          <button
            type="button"
            onClick={() => loadOrders()}
            disabled={loading}
            className="flex h-11 items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] px-4 text-[11px] font-bold text-white shadow-md shadow-[#4327c6]/20 transition hover:brightness-110 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </motion.section>

      <p className="text-[10px] text-slate-400">
        Diperbarui otomatis setiap 15 detik selama halaman ini terbuka.
      </p>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center text-xs text-slate-400">
          Memuat pesanan...
        </div>
      ) : sortedOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Radar size={25} />
          </div>
          <h3 className="mt-4 text-sm font-bold text-[#1d1d47]">
            Belum ada pesanan untuk dilacak
          </h3>
          <p className="mt-2 text-xs text-slate-400">
            Pesanan yang kamu buat akan tampil di sini.
          </p>
          <Link
            to="/member/menu"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#40369d] hover:text-[#1d1d47]"
          >
            Pesan Menu
            <ChevronRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {sortedOrders.map((order) => (
              <TrackingCard
                key={order.id}
                order={order}
                onCancel={handleCancel}
                cancelling={cancelling}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
