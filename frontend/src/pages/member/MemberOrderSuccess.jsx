import { useEffect } from 'react'
import { Link, useLocation, Navigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  Check,
  Clock,
  ClipboardList,
  ArrowRight,
  UtensilsCrossed,
  Package,
  CreditCard,
  MapPin,
  Radar,
  Sparkles,
} from 'lucide-react'

import { formatCurrency } from '../../utils/ordering'

const STATUS_LABEL = {
  pending: 'Menunggu Konfirmasi',
  confirmed: 'Dikonfirmasi',
  preparing: 'Sedang Diproses',
  ready: 'Siap Diambil',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}

function formatDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function formatTime(value) {
  if (!value) return '-'
  return `${new Date(value).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })} WIB`
}

function formatPoints(value) {
  return new Intl.NumberFormat('id-ID').format(Number(value) || 0)
}

export default function MemberOrderSuccess() {
  const location = useLocation()
  const order = location.state?.order
  const cartItems = location.state?.items || []

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  if (!order) {
    return <Navigate to="/member/orders" replace />
  }

  const isDineIn = order.order_type !== 'takeaway'

  return (
    <div className="mx-auto max-w-[800px] pb-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="overflow-hidden rounded-[26px] border border-slate-100 bg-white shadow-sm"
      >
        <div className="relative overflow-hidden bg-[linear-gradient(180deg,#201670_0%,#2f209a_50%,#4327c6_100%)] px-6 py-12 text-center text-white">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#c7c2f4]/15 blur-3xl" />

          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 180 }}
            className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#c7c2f4]/30 bg-[#c7c2f4] text-[#1d1d47] shadow-xl"
          >
            <Check size={38} strokeWidth={3} />
          </motion.div>

          <p className="relative mt-6 text-[10px] font-bold uppercase tracking-[2px] text-[#c7c2f4]">
            Order Submitted
          </p>

          <h1 className="relative mt-2 text-2xl font-bold md:text-3xl">
            Pesanan Berhasil Dibuat!
          </h1>

          <p className="relative mx-auto mt-3 max-w-md text-[11px] leading-relaxed text-slate-300">
            Terima kasih sudah memesan di BIRONA. Pesananmu sudah masuk ke
            sistem dan sedang menunggu konfirmasi.
          </p>
        </div>

        <div className="space-y-6 p-5 sm:p-8">
          {/* Status */}
          <div className="flex items-center gap-4 rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Clock size={21} />
            </div>

            <div>
              <p className="text-[12px] font-bold text-amber-800">
                {STATUS_LABEL[order.status] || 'Menunggu Konfirmasi'}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-amber-700">
                Pesananmu akan diproses setelah dikonfirmasi oleh pihak BIRONA.
              </p>
            </div>
          </div>

          {Number(order.points) > 0 && (
            <div className="flex items-center gap-4 rounded-2xl border border-[#c7c2f4]/60 bg-[#c7c2f4]/10 p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#c7c2f4]/30 text-[#40369d]">
                <Sparkles size={21} />
              </div>

              <div>
                <p className="text-[12px] font-bold text-[#25245f]">
                  +{formatPoints(order.points)} Poin Membership
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  Poin otomatis masuk ke akunmu dari pembelian ini.
                </p>
              </div>
            </div>
          )}

          {/* Order ID */}
          <div className="rounded-2xl border border-slate-100 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Nomor Pesanan
            </p>

            <div className="mt-2 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <h2 className="break-all text-lg font-extrabold tracking-wide text-[#25245f]">
                {order.id}
              </h2>

              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(order.id)}
                className="self-start rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-500 transition hover:bg-slate-50 sm:self-auto"
              >
                Salin ID
              </button>
            </div>

            <p className="mt-2 text-[10px] text-slate-400">
              {formatDate(order.created_at)} · {formatTime(order.created_at)}
            </p>
          </div>

          {/* Details */}
          <section>
            <h3 className="mb-4 text-sm font-bold text-[#25245f]">
              Detail Pesanan
            </h3>

            <div className="space-y-4">
              {(order.items || []).map((item, index) => {
                const cartItem = cartItems.find(
                  (entry) => entry.productId === item.menu_id
                )

                return (
                  <div key={`${item.menu_id}-${index}`} className="flex gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {cartItem?.image ? (
                        <img
                          src={cartItem.image}
                          alt={item.menu_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-300">
                          <UtensilsCrossed size={20} />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="text-[11px] font-bold text-[#25245f]">
                        {item.menu_name}
                      </h4>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {item.qty} item × {formatCurrency(item.price)}
                      </p>

                      {cartItem?.notes && (
                        <p className="mt-1 text-[9px] text-slate-400">
                          Catatan: {cartItem.notes}
                        </p>
                      )}
                    </div>

                    <p className="shrink-0 text-[11px] font-bold text-[#25245f]">
                      {formatCurrency(item.subtotal)}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Order Information */}
          <section className="rounded-2xl bg-slate-50 p-5">
            <h3 className="mb-4 text-[12px] font-bold text-[#25245f]">
              Informasi Pesanan
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 text-[11px]">
                <span className="flex items-center gap-2 text-slate-500">
                  {isDineIn ? <UtensilsCrossed size={14} /> : <Package size={14} />}
                  Metode Pesanan
                </span>
                <span className="font-bold text-[#25245f]">
                  {isDineIn ? 'Dine In' : 'Take Away'}
                </span>
              </div>

              {order.table_number && (
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-2 text-slate-500">
                    <MapPin size={14} />
                    Nomor Meja
                  </span>
                  <span className="font-bold text-[#25245f]">
                    {order.table_number}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-2 text-slate-500">
                  <CreditCard size={14} />
                  Pembayaran
                </span>
                <span className="font-bold text-[#25245f]">
                  {order.payment_method === 'qris' ? 'QRIS' : 'Cash'}
                </span>
              </div>

              {order.notes && (
                <div className="border-t border-slate-200 pt-3">
                  <p className="text-[10px] text-slate-400">Catatan</p>
                  <p className="mt-1 text-[11px] text-slate-700">
                    {order.notes}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="text-[12px] font-bold text-[#25245f]">
                  Total Pembayaran
                </span>
                <span className="text-lg font-extrabold text-[#40369d]">
                  {formatCurrency(order.total)}
                </span>
              </div>
            </div>
          </section>

          {/* Action */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Link
              to="/member/orders"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3.5 text-[11px] font-bold text-[#25245f] transition hover:bg-slate-50"
            >
              <ClipboardList size={15} />
              Riwayat
            </Link>

            <Link
              to="/member/tracking"
              className="flex items-center justify-center gap-2 rounded-xl border border-[#c7c2f4]/50 bg-[#c7c2f4]/10 py-3.5 text-[11px] font-bold text-[#40369d] transition hover:bg-[#c7c2f4]/20"
            >
              <Radar size={15} />
              Lacak Pesanan
            </Link>

            <Link
              to="/member/menu"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#1d1d47] py-3.5 text-[11px] font-bold text-white transition hover:bg-[#342a91]"
            >
              Pesan Lagi
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
