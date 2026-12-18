
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  UtensilsCrossed,
  X,
  ShieldCheck,
  PackageCheck,
} from 'lucide-react'

import {
  ORDER_EVENTS,
  getCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
  getCartTotal,
  formatCurrency,
} from '../../utils/ordering'

export default function MemberCart() {
  const navigate = useNavigate()

  const [cart, setCart] = useState([])
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [notice, setNotice] = useState('')

  const loadCart = () => {
    setCart(getCart())
  }

  useEffect(() => {
    loadCart()

    const handleCartUpdate = () => {
      loadCart()
    }

    window.addEventListener(ORDER_EVENTS.cart, handleCartUpdate)

    return () => {
      window.removeEventListener(ORDER_EVENTS.cart, handleCartUpdate)
    }
  }, [])

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const showNotice = (message) => {
    setNotice(message)

    window.setTimeout(() => {
      setNotice('')
    }, 2500)
  }

  const handleQuantityChange = (item, quantity) => {
    const success = updateCartQuantity(item.cartId, quantity)

    if (success) {
      loadCart()
    }
  }

  const handleRemove = (item) => {
    const success = removeFromCart(item.cartId)

    if (success) {
      loadCart()
      showNotice(`${item.name} berhasil dihapus dari keranjang.`)
    }
  }

  const handleClearCart = () => {
    const success = clearCart()

    if (success) {
      loadCart()
      setShowClearConfirm(false)
      showNotice('Keranjang berhasil dikosongkan.')
    }
  }

  const handleCheckout = () => {
    navigate('/member/checkout')
  }

  return (
    <div className="mx-auto max-w-[1250px] space-y-6 pb-10">

      {/* Header */}
      <section className="relative overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,#201670_0%,#2f209a_50%,#4327c6_100%)] px-6 py-7 text-white shadow-xl shadow-[#2f209a]/20 md:px-8 md:py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#c7c2f4]/15 blur-3xl" />

        <div className="relative z-10">
          <Link
            to="/member/menu"
            className="mb-5 inline-flex items-center gap-2 text-[11px] font-medium text-slate-300 transition hover:text-[#e6ca8a]"
          >
            <ArrowLeft size={15} />
            Kembali ke Menu
          </Link>

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <ShoppingCart size={15} className="text-[#e6ca8a]" />
                <span className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#e6ca8a]">
                  Your Shopping Cart
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                Keranjang Belanja
              </h1>

              <p className="mt-2 text-[12px] text-slate-300">
                Periksa kembali pilihan menu sebelum melanjutkan pesanan.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.08] px-4 py-3 backdrop-blur">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c7c2f4] text-[#1d1d47]">
                <ShoppingBag size={19} />
              </div>

              <div>
                <p className="text-[10px] text-slate-300">
                  Total Produk
                </p>
                <p className="text-lg font-bold">
                  {totalItems} Item
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {cart.length > 0 ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">

          {/* Cart Items */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-sm font-bold text-[#25245f]">
                  Daftar Pesanan
                </h2>
                <p className="mt-1 text-[10px] text-slate-400">
                  {totalItems} produk dalam keranjang
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-[10px] font-semibold text-red-500 transition hover:bg-red-50"
              >
                <Trash2 size={13} />
                Kosongkan
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              <AnimatePresence initial={false}>
                {cart.map((item) => (
                  <motion.article
                    key={item.cartId}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:px-6"
                  >
                    {/* Product Image */}
                    <div className="flex items-start gap-4">
                      <div className="h-[90px] w-[105px] shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.src =
                              'https://placehold.co/300x250/f1f5f9/64748b?text=BIRONA'
                          }}
                        />
                      </div>

                      <div className="min-w-0 flex-1 sm:hidden">
                        <h3 className="text-[13px] font-bold text-[#25245f]">
                          {item.name}
                        </h3>

                        <p className="mt-1 text-[11px] font-bold text-[#40369d]">
                          {formatCurrency(item.price)}
                        </p>

                        {item.variant?.name && (
                          <p className="mt-1 text-[10px] text-slate-400">
                            Varian: {item.variant.name}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Product Details */}
                    <div className="hidden min-w-0 flex-1 sm:block">
                      <h3 className="text-[13px] font-bold text-[#25245f]">
                        {item.name}
                      </h3>

                      {item.variant?.name && (
                        <p className="mt-1 text-[10px] text-slate-500">
                          Varian: {item.variant.name}
                        </p>
                      )}

                      {item.toppings?.length > 0 && (
                        <p className="mt-1 text-[10px] text-slate-500">
                          Topping: {item.toppings.map((topping) => topping.name).join(', ')}
                        </p>
                      )}

                      {item.notes && (
                        <p className="mt-1 line-clamp-2 text-[10px] italic text-slate-400">
                          Catatan: {item.notes}
                        </p>
                      )}

                      <p className="mt-2 text-[12px] font-bold text-[#40369d]">
                        {formatCurrency(item.price)}
                        <span className="ml-1 text-[10px] font-normal text-slate-400">
                          / item
                        </span>
                      </p>
                    </div>

                    {/* Quantity and Total */}
                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-3">
                      <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleQuantityChange(item, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus size={13} />
                        </button>

                        <span className="min-w-5 text-center text-xs font-bold text-[#25245f]">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            handleQuantityChange(item, item.quantity + 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1d1d47] text-white transition hover:bg-[#342a91]"
                          aria-label="Tambah jumlah"
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <p className="text-[12px] font-extrabold text-[#25245f]">
                          {formatCurrency(item.price * item.quantity)}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleRemove(item)}
                          title="Hapus produk"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>

            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
              <Link
                to="/member/menu"
                className="inline-flex items-center gap-2 text-[11px] font-bold text-[#40369d] transition hover:text-[#25245f]"
              >
                <Plus size={15} />
                Tambah Menu Lainnya
              </Link>
            </div>
          </section>

          {/* Order Summary */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-sm font-bold text-[#25245f]">
                Ringkasan Pesanan
              </h2>

              <p className="mt-1 text-[10px] text-slate-400">
                Detail perhitungan pembayaranmu.
              </p>

              <div className="my-5 space-y-3 border-b border-dashed border-slate-200 pb-5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    Total Produk ({totalItems} item)
                  </span>
                  <span className="font-semibold text-slate-700">
                    {formatCurrency(subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    Diskon
                  </span>
                  <span className="font-semibold text-slate-400">
                    - {formatCurrency(0)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    Biaya tambahan
                  </span>
                  <span className="font-semibold text-slate-400">
                    {formatCurrency(0)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#25245f]">
                  Total Pembayaran
                </span>
                <span className="text-xl font-extrabold text-[#40369d]">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d1d47] py-3.5 text-[12px] font-bold text-white shadow-lg shadow-[#1d1d47]/15 transition hover:bg-[#342a91] active:scale-[0.98]"
              >
                Lanjut ke Checkout
                <ArrowRight size={16} />
              </button>

              <p className="mt-3 text-center text-[9px] leading-relaxed text-slate-400">
                Periksa kembali pesanan sebelum melakukan pembayaran.
              </p>
            </section>

            <section className="rounded-2xl border border-[#c7c2f4]/20 bg-[#c7c2f4]/10 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#40369d]">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h3 className="text-[11px] font-bold text-[#25245f]">
                    Pemesanan Praktis
                  </h3>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                    Pilih metode Dine In atau Take Away serta metode pembayaran
                    yang tersedia saat checkout.
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      ) : (
        /* Empty Cart */
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-100 bg-white px-5 py-16 text-center shadow-sm"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[25px] bg-[#c7c2f4]/15 text-[#40369d]">
            <ShoppingCart size={32} strokeWidth={1.5} />
          </div>

          <h2 className="mt-6 text-lg font-bold text-[#25245f]">
            Keranjangmu Masih Kosong
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-[11px] leading-relaxed text-slate-400">
            Sepertinya kamu belum memilih menu apa pun. Yuk, temukan menu
            favoritmu dan tambahkan ke keranjang.
          </p>

          <Link
            to="/member/menu"
            className="mx-auto mt-6 inline-flex items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] px-6 py-3 text-[11px] font-bold text-white shadow-md shadow-[#4327c6]/20 transition hover:brightness-110"
          >
            <UtensilsCrossed size={15} />
            Jelajahi Menu
            <ArrowRight size={14} />
          </Link>
        </motion.section>
      )}

      {/* Clear Cart Confirmation */}
      <AnimatePresence>
        {showClearConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0e0a3a]/55 p-5 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowClearConfirm(false)
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-[380px] rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-500">
                <Trash2 size={21} />
              </div>

              <h3 className="mt-4 text-base font-bold text-[#25245f]">
                Kosongkan Keranjang?
              </h3>

              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                Semua produk yang ada di keranjang akan dihapus. Tindakan ini
                tidak dapat dibatalkan.
              </p>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Batal
                </button>

                <button
                  type="button"
                  onClick={handleClearCart}
                  className="flex-1 rounded-xl bg-red-500 py-3 text-[11px] font-bold text-white transition hover:bg-red-600"
                >
                  Ya, Kosongkan
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notification */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-24 right-4 z-[120] flex max-w-[calc(100vw-32px)] items-center gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3.5 shadow-xl lg:bottom-6 lg:right-6 lg:max-w-[calc(100vw-48px)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <PackageCheck size={17} />
            </span>
            <p className="text-[11px] font-semibold text-slate-700">
              {notice}
            </p>
            <button
              type="button"
              onClick={() => setNotice('')}
              className="text-slate-400 hover:text-slate-700"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
