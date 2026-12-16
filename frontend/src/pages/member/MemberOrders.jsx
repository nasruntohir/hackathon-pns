import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Search,
  ShoppingBag,
  CalendarDays,
  Clock3,
  ChevronRight,
  X,
  ArrowDownLeft,
  Filter,
  MapPin,
  RefreshCw,
  Radar,
} from 'lucide-react'

import { getMyOrders } from '../service/orderService'
import { getErrorMessage } from '../service/api'
import { formatCurrency } from '../../utils/ordering'
import {
  ORDER_STATUS,
  formatOrderDate,
  formatOrderTime,
  statusMeta,
} from '../../utils/orderStatus'

function OrderStatus({ status }) {
  const config = statusMeta(status)
  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${config.className}`}
    >
      <Icon size={12} />
      {config.label}
    </span>
  )
}

const filters = [
  { value: 'all', label: 'Semua' },
  ...Object.entries(ORDER_STATUS).map(([value, meta]) => ({
    value,
    label: meta.short,
  })),
]

function OrderDetailModal({ order, onClose }) {
  const isDineIn = order.order_type !== 'takeaway'

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#07172d]/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="my-auto w-full max-w-[540px] overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#40369d]">
              Transaction Detail
            </p>
            <h3 className="mt-1 text-lg font-bold text-[#1d1d47]">
              Detail Pesanan
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400">Order ID</p>
                <p className="mt-1 break-all text-xs font-bold text-[#1d1d47]">
                  {order.id}
                </p>
              </div>
              <OrderStatus status={order.status} />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <CalendarDays size={14} />
                {formatOrderDate(order.created_at)}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock3 size={14} />
                {formatOrderTime(order.created_at)}
              </span>
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-bold text-[#1d1d47]">
              Rincian Item
            </h4>

            <div className="space-y-3">
              {(order.items || []).map((item, index) => (
                <div
                  key={`${item.menu_id}-${index}`}
                  className="flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-700">
                      {item.menu_name}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {item.qty} × {formatCurrency(item.price)}
                    </p>
                  </div>
                  <p className="text-xs font-bold text-[#1d1d47]">
                    {formatCurrency(item.subtotal)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-dashed border-slate-200 pt-4">
            <div className="flex justify-between">
              <span className="text-sm font-bold text-[#1d1d47]">
                Total Pembayaran
              </span>
              <span className="text-lg font-extrabold text-[#1d1d47]">
                {formatCurrency(order.total)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-100 p-3">
              <p className="text-[10px] text-slate-400">Metode Pesanan</p>
              <p className="mt-1 text-xs font-bold text-[#1d1d47]">
                {isDineIn ? 'Dine In' : 'Take Away'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 p-3">
              <p className="text-[10px] text-slate-400">Pembayaran</p>
              <p className="mt-1 text-xs font-bold text-[#1d1d47]">
                {order.payment_method === 'qris' ? 'QRIS' : 'Cash'}
              </p>
            </div>
          </div>

          {order.table_number && (
            <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3">
              <MapPin size={15} className="mt-0.5 shrink-0 text-[#40369d]" />
              <div>
                <p className="text-[10px] text-slate-400">Nomor Meja</p>
                <p className="mt-1 text-xs font-semibold text-[#1d1d47]">
                  Meja {order.table_number}
                </p>
              </div>
            </div>
          )}

          {order.notes && (
            <div className="rounded-xl border border-slate-100 p-3">
              <p className="text-[10px] text-slate-400">Catatan</p>
              <p className="mt-1 text-xs text-slate-600">{order.notes}</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default function MemberOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)

  async function loadOrders() {
    setLoading(true)
    setError('')

    try {
      const data = await getMyOrders()
      setOrders(data)
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  const filteredOrders = useMemo(() => {
    const keyword = search.toLowerCase()

    return orders.filter((order) => {
      const matchesFilter =
        activeFilter === 'all' || order.status === activeFilter

      const matchesSearch =
        String(order.id || '').toLowerCase().includes(keyword) ||
        (order.items || []).some((item) =>
          String(item.menu_name || '').toLowerCase().includes(keyword)
        )

      return matchesFilter && matchesSearch
    })
  }, [orders, activeFilter, search])

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#40369d]">
            Transaction Center
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1d1d47] sm:text-3xl">
            Riwayat Pesanan
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Seluruh pesanan yang pernah kamu buat lewat akun member ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/member/tracking"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1d1d47] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#342a91]"
          >
            <Radar size={16} />
            Lacak Pesanan
          </Link>

          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-500">
            <ShoppingBag size={16} className="text-[#40369d]" />
            {orders.length} Transaksi
          </div>
        </div>
      </motion.section>

      {/* Search & Filters */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#1d1d47]">
              Semua Aktivitas
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              Cari transaksi atau filter berdasarkan status.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-[420px]">
            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari ID atau nama menu..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-xs outline-none transition focus:border-[#40369d] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={loadOrders}
              disabled={loading}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-[11px] font-bold text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <div className="mr-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Filter size={13} />
            Filter
          </div>

          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setActiveFilter(filter.value)}
              className={`rounded-lg px-3 py-2.5 text-[11px] font-bold transition sm:px-4 ${
                activeFilter === filter.value
                  ? 'bg-[#1d1d47] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-500 hover:border-[#c7c2f4] hover:text-[#1d1d47]'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
          {error}
        </div>
      )}

      {/* Order List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1d1d47]">
            Daftar Transaksi
          </h2>
          <p className="text-[10px] text-slate-400">
            Menampilkan {filteredOrders.length} transaksi
          </p>
        </div>

        <AnimatePresence mode="popLayout">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center text-xs text-slate-400">
              Memuat riwayat pesanan...
            </div>
          ) : filteredOrders.length > 0 ? (
            filteredOrders.map((order, index) => {
              const meta = statusMeta(order.status)
              const StatusIcon = meta.icon

              return (
                <motion.article
                  key={order.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2, delay: index * 0.025 }}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.className}`}
                      >
                        <StatusIcon size={21} />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-all text-xs font-bold text-[#1d1d47]">
                            {order.id}
                          </h3>
                          <OrderStatus status={order.status} />
                        </div>

                        <p className="mt-2 line-clamp-2 text-xs font-medium text-slate-600">
                          {(order.items || [])
                            .map((item) => `${item.menu_name} ×${item.qty}`)
                            .join(', ')}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <CalendarDays size={12} />
                            {formatOrderDate(order.created_at)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock3 size={12} />
                            {formatOrderTime(order.created_at)}
                          </span>
                          {order.table_number && (
                            <span className="flex items-center gap-1">
                              <MapPin size={12} />
                              Meja {order.table_number}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:border-0 sm:pt-0">
                      <div>
                        <p className="text-[10px] text-slate-400">
                          Total Transaksi
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-[#1d1d47]">
                          {formatCurrency(order.total)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-[11px] font-bold text-[#1d1d47] transition hover:border-[#c7c2f4] hover:bg-[#c7c2f4]/10"
                      >
                        Detail
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>

                  {order.status === 'completed' && (
                    <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-[10px] text-slate-500 sm:px-6">
                      <ArrowDownLeft size={14} className="text-emerald-600" />
                      Transaksi berhasil diselesaikan
                    </div>
                  )}
                </motion.article>
              )
            })
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag size={25} />
              </div>
              <h3 className="mt-4 text-sm font-bold text-[#1d1d47]">
                {orders.length === 0
                  ? 'Belum ada riwayat pesanan'
                  : 'Transaksi tidak ditemukan'}
              </h3>
              <p className="mt-2 text-xs text-slate-400">
                {orders.length === 0
                  ? 'Pesanan yang Anda buat akan muncul di sini.'
                  : 'Coba ubah kata kunci atau filter pencarian Anda.'}
              </p>
              {orders.length === 0 ? (
                <Link
                  to="/member/menu"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#40369d] hover:text-[#1d1d47]"
                >
                  Pesan Menu
                  <ChevronRight size={14} />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setActiveFilter('all')
                  }}
                  className="mt-4 text-xs font-bold text-[#40369d] hover:text-[#1d1d47]"
                >
                  Reset pencarian
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <OrderDetailModal
            order={selectedOrder}
            onClose={() => setSelectedOrder(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
