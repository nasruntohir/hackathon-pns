
import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Search,
  ShoppingBag,
  CalendarDays,
  Clock3,
  CheckCircle2,
  XCircle,
  Truck,
  ChevronRight,
  X,
  Star,
  ReceiptText,
  ArrowDownLeft,
  Filter,
  MessageSquareText,
  PackageCheck,
  MapPin,
} from 'lucide-react'

const initialOrders = [
  {
    id: 'BRN-20261202-0081',
    date: '02 Desember 2026',
    time: '13:45 WIB',
    items: [
      { name: 'Signature Chicken Rice', quantity: 2, price: 35000 },
      { name: 'Iced Lychee Tea', quantity: 1, price: 15000 },
    ],
    subtotal: 85000,
    discount: 0,
    total: 85000,
    points: 120,
    status: 'completed',
    payment: 'QRIS',
    branch: 'BIRONA Bogor',
    rating: null,
    review: '',
  },
  {
    id: 'BRN-20261130-0078',
    date: '30 November 2026',
    time: '19:20 WIB',
    items: [
      { name: 'Beef Teriyaki Bowl', quantity: 1, price: 45000 },
      { name: 'Matcha Latte', quantity: 1, price: 22000 },
    ],
    subtotal: 67000,
    discount: 0,
    total: 67000,
    points: 95,
    status: 'processing',
    payment: 'Cash',
    branch: 'BIRONA Bogor',
    rating: null,
    review: '',
  },
  {
    id: 'BRN-20261128-0076',
    date: '28 November 2026',
    time: '12:15 WIB',
    items: [
      { name: 'Voucher Reward Rp25.000', quantity: 1, price: 25000 },
    ],
    subtotal: 25000,
    discount: 25000,
    total: 0,
    points: -500,
    status: 'completed',
    payment: 'Member Points',
    branch: 'BIRONA Rewards',
    rating: null,
    review: '',
  },
  {
    id: 'BRN-20261125-0072',
    date: '25 November 2026',
    time: '18:10 WIB',
    items: [
      { name: 'Crispy Chicken', quantity: 1, price: 40000 },
      { name: 'Mineral Water', quantity: 1, price: 10000 },
      { name: 'French Fries', quantity: 1, price: 15000 },
    ],
    subtotal: 65000,
    discount: 0,
    total: 65000,
    points: 85,
    status: 'completed',
    payment: 'QRIS',
    branch: 'BIRONA Bogor',
    rating: 5,
    review: 'Makanan enak, pelayanan cepat!',
  },
  {
    id: 'BRN-20261122-0068',
    date: '22 November 2026',
    time: '20:30 WIB',
    items: [
      { name: 'Chicken Katsu', quantity: 1, price: 42000 },
      { name: 'Lemon Tea', quantity: 1, price: 18000 },
    ],
    subtotal: 60000,
    discount: 0,
    total: 60000,
    points: 0,
    status: 'cancelled',
    payment: 'QRIS',
    branch: 'BIRONA Bogor',
    rating: null,
    review: '',
  },
  {
    id: 'BRN-20261118-0061',
    date: '18 November 2026',
    time: '14:05 WIB',
    items: [
      { name: 'Beef Blackpepper', quantity: 1, price: 50000 },
      { name: 'Iced Tea', quantity: 1, price: 10000 },
    ],
    subtotal: 60000,
    discount: 0,
    total: 60000,
    points: 80,
    status: 'completed',
    payment: 'Cash',
    branch: 'BIRONA Bogor',
    rating: 4,
    review: 'Rasa enak dan porsinya pas.',
  },
]

const statusConfig = {
  completed: {
    label: 'Selesai',
    className: 'bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
  },
  processing: {
    label: 'Diproses',
    className: 'bg-blue-50 text-blue-700',
    icon: Clock3,
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'bg-red-50 text-red-600',
    icon: XCircle,
  },
}

const filters = [
  { value: 'all', label: 'Semua' },
  { value: 'completed', label: 'Selesai' },
  { value: 'processing', label: 'Diproses' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

function OrderStatus({ status }) {
  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${config.className}`}>
      <Icon size={12} />
      {config.label}
    </span>
  )
}

function RatingStars({ value, onChange, interactive = false }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(star)}
          className={`${interactive ? 'cursor-pointer transition hover:scale-110' : 'cursor-default'}`}
          aria-label={`Beri ${star} bintang`}
        >
          <Star
            size={interactive ? 27 : 14}
            fill={star <= value ? '#d7b56d' : 'none'}
            className={star <= value ? 'text-[#d7b56d]' : 'text-slate-300'}
          />
        </button>
      ))}
    </div>
  )
}

function OrderDetailModal({ order, onClose, onReview }) {
  const [rating, setRating] = useState(order.rating || 0)
  const [review, setReview] = useState(order.review || '')
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [error, setError] = useState('')

  if (!order) return null

  const handleReviewSubmit = () => {
    if (!rating) {
      setError('Pilih rating bintang terlebih dahulu.')
      return
    }

    onReview(order.id, rating, review)
    setShowReviewForm(false)
    setError('')
  }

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
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b18c45]">
              Transaction Detail
            </p>
            <h3 className="mt-1 text-lg font-bold text-[#102b50]">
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

        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-6">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] text-slate-400">Order ID</p>
                <p className="mt-1 text-xs font-bold text-[#102b50]">
                  {order.id}
                </p>
              </div>
              <OrderStatus status={order.status} />
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <CalendarDays size={14} />
              {order.date} · {order.time}
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-bold text-[#102b50]">
              Rincian Item
            </h4>

            <div className="space-y-3">
              {order.items.map((item, index) => (
                <div key={index} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-700">
                      {item.name}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {item.quantity} × {formatCurrency(item.price)}
                    </p>
                  </div>
                  <p className="text-xs font-bold text-[#102b50]">
                    {formatCurrency(item.quantity * item.price)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-dashed border-slate-200 pt-4">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="mt-2 flex justify-between text-xs text-emerald-600">
              <span>Diskon</span>
              <span>-{formatCurrency(order.discount)}</span>
            </div>
            <div className="mt-4 flex justify-between">
              <span className="text-sm font-bold text-[#102b50]">
                Total Pembayaran
              </span>
              <span className="text-lg font-extrabold text-[#102b50]">
                {formatCurrency(order.total)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-100 p-3">
              <p className="text-[10px] text-slate-400">Metode Pembayaran</p>
              <p className="mt-1 text-xs font-bold text-[#102b50]">
                {order.payment}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 p-3">
              <p className="text-[10px] text-slate-400">Poin Transaksi</p>
              <p className={`mt-1 text-xs font-bold ${order.points >= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                {order.points > 0 ? '+' : ''}{order.points} Poin
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3">
            <MapPin size={15} className="mt-0.5 shrink-0 text-[#b18c45]" />
            <div>
              <p className="text-[10px] text-slate-400">Lokasi Transaksi</p>
              <p className="mt-1 text-xs font-semibold text-[#102b50]">
                {order.branch}
              </p>
            </div>
          </div>

          {order.status === 'completed' && (
            <div className="border-t border-slate-100 pt-4">
              {order.rating ? (
                <div className="rounded-xl bg-amber-50 p-4">
                  <p className="text-xs font-bold text-[#102b50]">
                    Ulasan Anda
                  </p>
                  <div className="mt-2">
                    <RatingStars value={order.rating} />
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    {order.review || 'Tidak ada komentar.'}
                  </p>
                </div>
              ) : (
                <>
                  {!showReviewForm ? (
                    <button
                      type="button"
                      onClick={() => setShowReviewForm(true)}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#d7b56d]/50 bg-[#d7b56d]/10 text-xs font-bold text-[#8d692c] hover:bg-[#d7b56d]/20"
                    >
                      <Star size={15} />
                      Berikan Rating & Ulasan
                    </button>
                  ) : (
                    <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-bold text-[#102b50]">
                        Bagaimana pengalaman Anda?
                      </p>

                      <RatingStars
                        value={rating}
                        onChange={setRating}
                        interactive
                      />

                      <textarea
                        value={review}
                        onChange={(event) => setReview(event.target.value)}
                        rows={3}
                        placeholder="Ceritakan pengalaman Anda..."
                        className="w-full resize-none rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-[#b18c45]"
                      />

                      {error && (
                        <p className="text-[11px] text-red-500">{error}</p>
                      )}

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setShowReviewForm(false)}
                          className="h-10 flex-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-500"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={handleReviewSubmit}
                          className="h-10 flex-1 rounded-lg bg-[#102b50] text-xs font-bold text-white"
                        >
                          Kirim Ulasan
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default function MemberOrders() {
  const [orders, setOrders] = useState(initialOrders)
  const [activeFilter, setActiveFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesFilter =
        activeFilter === 'all' || order.status === activeFilter

      const matchesSearch =
        order.id.toLowerCase().includes(search.toLowerCase()) ||
        order.items.some((item) =>
          item.name.toLowerCase().includes(search.toLowerCase())
        )

      return matchesFilter && matchesSearch
    })
  }, [orders, activeFilter, search])

  const completedCount = orders.filter(
    (order) => order.status === 'completed'
  ).length

  const totalPoints = orders.reduce(
    (sum, order) => sum + order.points,
    0
  )

  const totalTransactions = orders.filter(
    (order) => order.status === 'completed' && order.total > 0
  ).length

  const handleReview = (id, rating, review) => {
    setOrders((previous) =>
      previous.map((order) =>
        order.id === id
          ? { ...order, rating, review }
          : order
      )
    )

    setSelectedOrder((previous) =>
      previous?.id === id
        ? { ...previous, rating, review }
        : previous
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#b18c45]">
            Transaction Center
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#102b50] sm:text-3xl">
            Riwayat Pesanan
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Pantau semua transaksi, poin, dan aktivitas membership Anda.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-500 sm:self-auto">
          <ShoppingBag size={16} className="text-[#b18c45]" />
          {orders.length} Total Transaksi
        </div>
      </motion.section>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Total Transaksi',
            value: totalTransactions,
            description: 'Transaksi pembelian selesai',
            icon: ShoppingBag,
            color: 'bg-blue-50 text-blue-700',
          },
          {
            title: 'Pesanan Selesai',
            value: completedCount,
            description: 'Termasuk penukaran reward',
            icon: PackageCheck,
            color: 'bg-emerald-50 text-emerald-700',
          },
          {
            title: 'Akumulasi Poin',
            value: `${totalPoints > 0 ? '+' : ''}${totalPoints}`,
            description: 'Selisih poin dari aktivitas',
            icon: Star,
            color: 'bg-amber-50 text-amber-700',
          },
        ].map((item, index) => {
          const Icon = item.icon

          return (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {item.title}
                </p>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon size={19} />
                </div>
              </div>
              <p className="mt-4 text-3xl font-extrabold text-[#102b50]">
                {item.value}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {item.description}
              </p>
            </motion.div>
          )
        })}
      </section>

      {/* Search & Filters */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#102b50]">
              Semua Aktivitas
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              Cari transaksi atau filter berdasarkan status.
            </p>
          </div>

          <div className="relative w-full lg:max-w-[300px]">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari ID atau nama produk..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-xs outline-none transition focus:border-[#b18c45] focus:bg-white"
            />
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
              className={`rounded-lg px-4 py-2.5 text-[11px] font-bold transition ${
                activeFilter === filter.value
                  ? 'bg-[#102b50] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-500 hover:border-[#d7b56d] hover:text-[#102b50]'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      {/* Order List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#102b50]">
            Daftar Transaksi
          </h2>
          <p className="text-[10px] text-slate-400">
            Menampilkan {filteredOrders.length} transaksi
          </p>
        </div>

        <AnimatePresence mode="popLayout">
          {filteredOrders.length > 0 ? (
            filteredOrders.map((order, index) => (
              <motion.article
                key={order.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2, delay: index * 0.025 }}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      order.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-600'
                        : order.status === 'processing'
                          ? 'bg-blue-50 text-blue-600'
                          : 'bg-red-50 text-red-500'
                    }`}>
                      {order.status === 'completed' ? (
                        <CheckCircle2 size={21} />
                      ) : order.status === 'processing' ? (
                        <Truck size={21} />
                      ) : (
                        <XCircle size={21} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-bold text-[#102b50]">
                          {order.id}
                        </h3>
                        <OrderStatus status={order.status} />
                      </div>

                      <p className="mt-2 text-xs font-medium text-slate-600">
                        {order.items.map((item) => item.name).join(', ')}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <CalendarDays size={12} />
                          {order.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock3 size={12} />
                          {order.time}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:border-0 sm:pt-0">
                    <div>
                      <p className="text-[10px] text-slate-400">
                        Total Transaksi
                      </p>
                      <p className="mt-1 text-sm font-extrabold text-[#102b50]">
                        {formatCurrency(order.total)}
                      </p>
                      <p className={`mt-1 text-[10px] font-bold ${
                        order.points > 0
                          ? 'text-emerald-600'
                          : order.points < 0
                            ? 'text-amber-600'
                            : 'text-slate-400'
                      }`}>
                        {order.points > 0 ? '+' : ''}{order.points} Poin
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-[11px] font-bold text-[#102b50] transition hover:border-[#d7b56d] hover:bg-[#d7b56d]/10"
                    >
                      Detail
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>

                {order.status === 'completed' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:px-6">
                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                      <ArrowDownLeft size={14} className="text-emerald-600" />
                      Transaksi berhasil diselesaikan
                    </div>

                    {order.rating ? (
                      <div className="flex items-center gap-2">
                        <RatingStars value={order.rating} />
                        <span className="text-[10px] text-slate-400">
                          Sudah diulas
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="flex items-center gap-1.5 text-[10px] font-bold text-[#a47e37] hover:text-[#102b50]"
                      >
                        <MessageSquareText size={13} />
                        Berikan ulasan
                      </button>
                    )}
                  </div>
                )}
              </motion.article>
            ))
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag size={25} />
              </div>
              <h3 className="mt-4 text-sm font-bold text-[#102b50]">
                Transaksi tidak ditemukan
              </h3>
              <p className="mt-2 text-xs text-slate-400">
                Coba ubah kata kunci atau filter pencarian Anda.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setActiveFilter('all')
                }}
                className="mt-4 text-xs font-bold text-[#a47e37] hover:text-[#102b50]"
              >
                Reset pencarian
              </button>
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
            onReview={handleReview}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
