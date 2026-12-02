
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  UtensilsCrossed,
  Package,
  CreditCard,
  Banknote,
  QrCode,
  Check,
  ShieldCheck,
  Clock,
  MapPin,
  ClipboardList,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react'

import {
  ORDER_EVENTS,
  ORDER_TYPES,
  PAYMENT_METHODS,
  getCart,
  getCartTotal,
  createOrder,
  formatCurrency,
} from '../../utils/ordering'

export default function MemberCheckout() {
  const navigate = useNavigate()

  const [cart, setCart] = useState([])
  const [orderType, setOrderType] = useState(ORDER_TYPES.dineIn)
  const [payment, setPayment] = useState(PAYMENT_METHODS.cash)
  const [tableNumber, setTableNumber] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showConfirmation, setShowConfirmation] = useState(false)

  useEffect(() => {
    const currentCart = getCart()
    setCart(currentCart)

    const handleCartUpdate = () => {
      setCart(getCart())
    }

    window.addEventListener(ORDER_EVENTS.cart, handleCartUpdate)

    return () => {
      window.removeEventListener(ORDER_EVENTS.cart, handleCartUpdate)
    }
  }, [])

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
      ),
    [cart]
  )

  const totalItems = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart]
  )

  const isDineIn = orderType === ORDER_TYPES.dineIn

  const validateOrder = () => {
    if (!cart.length) {
      setError('Keranjang kamu masih kosong.')
      return false
    }

    if (isDineIn && !tableNumber.trim()) {
      setError('Nomor meja wajib diisi untuk pesanan Dine In.')
      return false
    }

    if (isDineIn && !/^[a-zA-Z0-9-]{1,10}$/.test(tableNumber.trim())) {
      setError('Nomor meja hanya boleh berisi huruf, angka, atau tanda hubung.')
      return false
    }

    setError('')
    return true
  }

  const handleConfirmOrder = () => {
    if (!validateOrder()) return

    setShowConfirmation(true)
  }

  const handleSubmitOrder = () => {
    if (isSubmitting) return

    setIsSubmitting(true)
    setError('')

    const result = createOrder({
      orderType,
      payment,
      tableNumber: isDineIn ? tableNumber.trim() : '',
      branch: 'BIRONA',
      notes: notes.trim(),
    })

    setIsSubmitting(false)

    if (!result.success) {
      setShowConfirmation(false)
      setError(result.message || 'Pesanan gagal dibuat. Silakan coba lagi.')
      setCart(getCart())
      return
    }

    navigate('/member/order-success', {
      replace: true,
      state: {
        order: result.order,
      },
    })
  }

  if (!cart.length) {
    return (
      <div className="mx-auto max-w-[850px] pb-10">
        <div className="rounded-[24px] border border-slate-100 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
            <ShoppingBag size={28} />
          </div>

          <h2 className="mt-5 text-lg font-bold text-[#183454]">
            Belum Ada Pesanan
          </h2>

          <p className="mt-2 text-[11px] text-slate-400">
            Tambahkan menu ke keranjang terlebih dahulu sebelum checkout.
          </p>

          <Link
            to="/member/menu"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#102b50] px-5 py-3 text-[11px] font-bold text-white transition hover:bg-[#24466f]"
          >
            Kembali ke Menu
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1250px] space-y-6 pb-10">

      {/* Header */}
      <section className="relative overflow-hidden rounded-[24px] bg-[#102b50] px-6 py-8 text-white shadow-xl shadow-[#102b50]/10 md:px-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#d6bd83]/15 blur-3xl" />

        <div className="relative z-10">
          <Link
            to="/member/cart"
            className="mb-5 inline-flex items-center gap-2 text-[11px] font-medium text-slate-300 transition hover:text-[#e6ca8a]"
          >
            <ArrowLeft size={15} />
            Kembali ke Keranjang
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d6bd83] text-[#102b50]">
              <ClipboardList size={23} />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#e6ca8a]">
                Complete Your Order
              </p>
              <h1 className="mt-1 text-2xl font-bold md:text-3xl">
                Checkout
              </h1>
            </div>
          </div>

          <p className="mt-4 max-w-xl text-[12px] leading-relaxed text-slate-300">
            Lengkapi informasi pesanan dan pilih metode pembayaran yang
            paling nyaman untukmu.
          </p>
        </div>
      </section>

      {/* Progress */}
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-100 bg-white p-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
            <Check size={14} />
          </span>
          <span className="text-[10px] font-bold text-slate-500">
            Keranjang
          </span>
        </div>

        <div className="h-px w-8 bg-[#d6bd83]" />

        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#102b50] text-[11px] font-bold text-white">
            2
          </span>
          <span className="text-[10px] font-bold text-[#183454]">
            Checkout
          </span>
        </div>

        <div className="h-px w-8 bg-slate-200" />

        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-400">
            3
          </span>
          <span className="text-[10px] font-medium text-slate-400">
            Selesai
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]">

        {/* Checkout Form */}
        <div className="space-y-5">

          {/* Order Type */}
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d6bd83]/15 text-[#a17c38]">
                <UtensilsCrossed size={19} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#183454]">
                  Metode Pesanan
                </h2>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Bagaimana kamu ingin menikmati pesanan?
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setOrderType(ORDER_TYPES.dineIn)
                  setError('')
                }}
                className={`relative rounded-xl border p-4 text-left transition ${
                  isDineIn
                    ? 'border-[#b89a5a] bg-[#d6bd83]/10'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {isDineIn && (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#a98846] text-white">
                    <Check size={12} />
                  </span>
                )}

                <UtensilsCrossed size={22} className={isDineIn ? 'text-[#a17c38]' : 'text-slate-400'} />

                <h3 className="mt-3 text-[12px] font-bold text-[#183454]">
                  Dine In
                </h3>

                <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                  Nikmati makanan langsung di tempat.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOrderType(ORDER_TYPES.takeaway)
                  setTableNumber('')
                  setError('')
                }}
                className={`relative rounded-xl border p-4 text-left transition ${
                  !isDineIn
                    ? 'border-[#b89a5a] bg-[#d6bd83]/10'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {!isDineIn && (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#a98846] text-white">
                    <Check size={12} />
                  </span>
                )}

                <Package size={22} className={!isDineIn ? 'text-[#a17c38]' : 'text-slate-400'} />

                <h3 className="mt-3 text-[12px] font-bold text-[#183454]">
                  Take Away
                </h3>

                <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                  Pesanan disiapkan untuk dibawa pulang.
                </p>
              </button>
            </div>

            <AnimatePresence>
              {isDineIn && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-5 border-t border-slate-100 pt-5">
                    <label className="mb-2 block text-[11px] font-bold text-[#183454]">
                      Nomor Meja <span className="text-red-500">*</span>
                    </label>

                    <div className="relative">
                      <MapPin
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="text"
                        value={tableNumber}
                        onChange={(event) => {
                          setTableNumber(event.target.value)
                          setError('')
                        }}
                        placeholder="Contoh: A01"
                        maxLength={10}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-[12px] outline-none transition focus:border-[#b89a5a] focus:bg-white"
                      />
                    </div>

                    <p className="mt-2 text-[10px] text-slate-400">
                      Masukkan nomor meja yang tersedia di lokasi BIRONA.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Payment */}
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d6bd83]/15 text-[#a17c38]">
                <CreditCard size={19} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#183454]">
                  Metode Pembayaran
                </h2>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Pilih cara pembayaran pesananmu.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setPayment(PAYMENT_METHODS.cash)}
                className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition ${
                  payment === PAYMENT_METHODS.cash
                    ? 'border-[#b89a5a] bg-[#d6bd83]/10'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  payment === PAYMENT_METHODS.cash
                    ? 'bg-[#d6bd83] text-[#102b50]'
                    : 'bg-slate-100 text-slate-500'
                }`}>
                  <Banknote size={21} />
                </div>

                <div className="flex-1">
                  <h3 className="text-[12px] font-bold text-[#183454]">
                    Cash
                  </h3>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Bayar langsung di kasir.
                  </p>
                </div>

                <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                  payment === PAYMENT_METHODS.cash
                    ? 'border-[#a98846] bg-[#a98846] text-white'
                    : 'border-slate-300'
                }`}>
                  {payment === PAYMENT_METHODS.cash && <Check size={12} />}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPayment(PAYMENT_METHODS.qris)}
                className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition ${
                  payment === PAYMENT_METHODS.qris
                    ? 'border-[#b89a5a] bg-[#d6bd83]/10'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  payment === PAYMENT_METHODS.qris
                    ? 'bg-[#d6bd83] text-[#102b50]'
                    : 'bg-slate-100 text-slate-500'
                }`}>
                  <QrCode size={21} />
                </div>

                <div className="flex-1">
                  <h3 className="text-[12px] font-bold text-[#183454]">
                    QRIS
                  </h3>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Pembayaran menggunakan QRIS.
                  </p>
                </div>

                <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                  payment === PAYMENT_METHODS.qris
                    ? 'border-[#a98846] bg-[#a98846] text-white'
                    : 'border-slate-300'
                }`}>
                  {payment === PAYMENT_METHODS.qris && <Check size={12} />}
                </span>
              </button>
            </div>

            {payment === PAYMENT_METHODS.qris && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
                <QrCode size={17} className="mt-0.5 shrink-0 text-blue-600" />
                <p className="text-[10px] leading-relaxed text-blue-700">
                  Pembayaran QRIS belum terhubung ke payment gateway.
                  Instruksi pembayaran akan diberikan oleh kasir setelah
                  pesanan dikonfirmasi.
                </p>
              </div>
            )}
          </section>

          {/* Notes */}
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-sm font-bold text-[#183454]">
              Catatan Tambahan
            </h2>

            <p className="mt-1 text-[10px] text-slate-400">
              Tambahkan instruksi khusus untuk keseluruhan pesanan (opsional).
            </p>

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              maxLength={200}
              placeholder="Contoh: Mohon siapkan pesanan secara bersamaan..."
              className="mt-4 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] outline-none transition focus:border-[#b89a5a] focus:bg-white"
            />

            <p className="mt-1 text-right text-[9px] text-slate-400">
              {notes.length}/200 karakter
            </p>
          </section>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />
              <p className="text-[11px] font-medium text-red-600">
                {error}
              </p>
            </motion.div>
          )}
        </div>

        {/* Summary */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-sm font-bold text-[#183454]">
              Ringkasan Pesanan
            </h2>

            <p className="mt-1 text-[10px] text-slate-400">
              {totalItems} item dalam pesananmu.
            </p>

            <div className="my-5 max-h-[280px] space-y-4 overflow-y-auto">
              {cart.map((item) => (
                <div key={item.cartId} className="flex gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />

                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#102b50] px-1 text-[9px] font-bold text-white">
                      {item.quantity}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-1 text-[11px] font-bold text-[#183454]">
                      {item.name}
                    </h3>

                    {item.variant?.name && (
                      <p className="mt-1 text-[9px] text-slate-400">
                        {item.variant.name}
                      </p>
                    )}

                    <p className="mt-1 text-[10px] font-bold text-[#a17c38]">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-dashed border-slate-200 pt-4">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-semibold text-slate-700">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Diskon</span>
                <span className="font-semibold text-slate-400">
                  {formatCurrency(0)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-[12px] font-bold text-[#183454]">
                Total
              </span>
              <span className="text-xl font-extrabold text-[#a17c38]">
                {formatCurrency(subtotal)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleConfirmOrder}
              disabled={isSubmitting || !cart.length}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#102b50] py-3.5 text-[12px] font-bold text-white shadow-lg shadow-[#102b50]/15 transition hover:bg-[#24466f] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Konfirmasi Pesanan
              <ArrowRight size={16} />
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-[9px] text-slate-400">
              <ShieldCheck size={13} className="text-emerald-500" />
              Informasi pesanan tersimpan di sistem.
            </div>
          </section>

          <section className="rounded-2xl border border-[#d6bd83]/20 bg-[#d6bd83]/10 p-4">
            <div className="flex items-start gap-3">
              <Clock size={17} className="mt-0.5 text-[#a17c38]" />
              <div>
                <h3 className="text-[11px] font-bold text-[#183454]">
                  Proses Pemesanan
                </h3>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  Setelah pesanan dikirim, status awalnya adalah menunggu
                  konfirmasi dari pihak BIRONA.
                </p>
              </div>
            </div>
          </section>
        </aside>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#081a30]/60 p-5 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !isSubmitting) {
                setShowConfirmation(false)
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              className="w-full max-w-[420px] rounded-[24px] bg-white p-6 shadow-2xl"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d6bd83]/20 text-[#a17c38]">
                <ClipboardList size={25} />
              </div>

              <h2 className="mt-5 text-center text-lg font-bold text-[#183454]">
                Konfirmasi Pesanan?
              </h2>

              <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-400">
                Pastikan informasi pesananmu sudah benar sebelum dikirim
                ke sistem BIRONA.
              </p>

              <div className="my-5 space-y-3 rounded-xl bg-slate-50 p-4">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Metode Pesanan</span>
                  <span className="font-bold text-[#183454]">
                    {orderType}
                  </span>
                </div>

                {isDineIn && (
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-500">Nomor Meja</span>
                    <span className="font-bold text-[#183454]">
                      {tableNumber}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Pembayaran</span>
                  <span className="font-bold text-[#183454]">
                    {payment}
                  </span>
                </div>

                <div className="flex justify-between border-t border-slate-200 pt-3 text-[12px]">
                  <span className="font-bold text-[#183454]">Total</span>
                  <span className="font-extrabold text-[#a17c38]">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setShowConfirmation(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Periksa Lagi
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmitOrder}
                  className="flex-1 rounded-xl bg-[#102b50] py-3 text-[11px] font-bold text-white transition hover:bg-[#24466f] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <LoaderCircle size={14} className="animate-spin" />
                      Memproses
                    </span>
                  ) : (
                    'Ya, Pesan'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
