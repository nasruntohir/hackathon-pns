
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  X,
  SlidersHorizontal,
  Star,
  Clock,
  UtensilsCrossed,
  Coffee,
  Check,
  ArrowRight,
  ShoppingBag,
  Sparkles,
} from 'lucide-react'

import {
  PRODUCT_CATEGORIES,
  ORDER_EVENTS,
  getCartCount,
  addToCart,
  formatCurrency,
} from '../../utils/ordering'
import { getMenus } from '../service/menuService'

const categoryIcons = {
  Semua: UtensilsCrossed,
  Makanan: UtensilsCrossed,
  Minuman: Coffee,
  Snack: ShoppingBag,
  Dessert: Sparkles,
}

// Menu dari backend diubah ke bentuk produk yang dipakai UI member.
function toProduct(menu) {
  const stock = Number(menu.stock) || 0

  return {
    id: menu.id,
    name: menu.name || 'Tanpa nama',
    category: menu.category || 'Makanan',
    description: menu.description || '',
    price: Number(menu.price) || 0,
    image: menu.image_url || '',
    stock,
    available: menu.is_available !== false && stock > 0,
    listed: menu.is_available !== false,
    featured: Boolean(menu.featured),
    variants: [],
    toppings: [],
  }
}

function ProductCard({ product, onSelect, index }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.045, 0.3),
      }}
      whileHover={{ y: -5 }}
      className="group overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_rgba(15,35,65,0.035)] transition-shadow duration-300 hover:shadow-[0_15px_35px_rgba(15,35,65,0.09)]"
    >
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="block w-full text-left"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
            onError={(event) => {
              event.currentTarget.src =
                'https://placehold.co/600x450/f1f5f9/64748b?text=BIRONA+Menu'
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#1d1d47]/35 to-transparent opacity-70" />

          {product.featured && (
            <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/30 bg-white/90 px-2.5 py-1 text-[10px] font-bold text-[#40369d] shadow-sm backdrop-blur-md">
              <Star size={11} fill="currentColor" />
              Best Seller
            </div>
          )}

          {!product.available && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#1d1d47]/60 backdrop-blur-[2px]">
              <span className="rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-700">
                Stok Habis
              </span>
            </div>
          )}

          <span className="absolute bottom-3 left-3 rounded-full bg-[#1d1d47]/75 px-3 py-1 text-[10px] font-medium text-white backdrop-blur-md">
            {product.category}
          </span>
        </div>

        <div className="p-4">
          <div className="flex min-h-[45px] items-start justify-between gap-2">
            <h3 className="text-[14px] font-bold leading-snug text-[#25245f] transition-colors group-hover:text-[#40369d]">
              {product.name}
            </h3>
          </div>

          <p className="mt-1 line-clamp-2 min-h-[36px] text-[11px] leading-relaxed text-slate-400">
            {product.description}
          </p>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-slate-400">
                Mulai dari
              </p>
              <p className="mt-0.5 text-[15px] font-extrabold text-[#25245f]">
                {formatCurrency(product.price)}
              </p>
              <p className="mt-0.5 text-[9px] font-semibold text-slate-400">
                Sisa {product.stock} pcs
              </p>
            </div>

            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1d1d47] text-[#c7c2f4] transition-all duration-200 group-hover:bg-[#c7c2f4] group-hover:text-[#1d1d47]">
              <Plus size={18} />
            </span>
          </div>
        </div>
      </button>
    </motion.article>
  )
}

function ProductModal({ product, onClose, onAdd }) {
  const [variant, setVariant] = useState(product.variants?.[0] || null)
  const [selectedToppings, setSelectedToppings] = useState([])
  const [quantity, setQuantity] = useState(1)
  const [notes, setNotes] = useState('')
  const [added, setAdded] = useState(false)

  const toppingsTotal = selectedToppings.reduce(
    (sum, topping) => sum + Number(topping.price || 0),
    0
  )

  const totalPrice =
    Number(product.price || 0) +
    Number(variant?.price || 0) +
    toppingsTotal

  const toggleTopping = (topping) => {
    setSelectedToppings((current) =>
      current.some((item) => item.name === topping.name)
        ? current.filter((item) => item.name !== topping.name)
        : [...current, topping]
    )
  }

  const handleAdd = () => {
    const success = onAdd(product, {
      variant,
      toppings: selectedToppings,
      quantity,
      notes,
    })

    if (success) {
      setAdded(true)
      setTimeout(onClose, 550)
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0e0a3a]/60 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 35, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 25, scale: 0.98 }}
        transition={{ duration: 0.25 }}
        className="max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-t-[26px] bg-white shadow-2xl sm:rounded-[26px]"
      >
        <div className="relative h-[210px] overflow-hidden sm:h-[230px]">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#1d1d47]/70 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 backdrop-blur transition hover:bg-white"
          >
            <X size={18} />
          </button>

          <div className="absolute bottom-5 left-5 right-5">
            <span className="rounded-full bg-[#c7c2f4] px-3 py-1 text-[10px] font-bold text-[#1d1d47]">
              {product.category}
            </span>
            <h2 className="mt-2 text-2xl font-bold text-white">
              {product.name}
            </h2>
          </div>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <div>
            <p className="text-[12px] leading-relaxed text-slate-500">
              {product.description}
            </p>
            <p className="mt-2 text-lg font-extrabold text-[#25245f]">
              {formatCurrency(product.price)}
            </p>
          </div>

          {/* Variant */}
          {product.variants?.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[13px] font-bold text-[#25245f]">
                  Pilih Ukuran / Varian
                </h3>
                <span className="text-[10px] text-slate-400">
                  Wajib dipilih
                </span>
              </div>

              <div className="space-y-2">
                {product.variants.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setVariant(item)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                      variant?.name === item.name
                        ? 'border-[#4f46c8] bg-[#c7c2f4]/10'
                        : 'border-slate-100 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                          variant?.name === item.name
                            ? 'border-[#4f46c8] bg-[#4f46c8]'
                            : 'border-slate-300'
                        }`}
                      >
                        {variant?.name === item.name && (
                          <Check size={10} className="text-white" />
                        )}
                      </span>
                      <span className="text-[12px] font-semibold text-slate-700">
                        {item.name}
                      </span>
                    </div>

                    <span className="text-[11px] font-semibold text-slate-500">
                      {item.price > 0
                        ? `+${formatCurrency(item.price)}`
                        : 'Harga normal'}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Toppings */}
          {product.toppings?.length > 0 && (
            <section>
              <h3 className="mb-3 text-[13px] font-bold text-[#25245f]">
                Tambahan Topping
              </h3>

              <div className="space-y-2">
                {product.toppings.map((topping) => {
                  const checked = selectedToppings.some(
                    (item) => item.name === topping.name
                  )

                  return (
                    <button
                      key={topping.name}
                      type="button"
                      onClick={() => toggleTopping(topping)}
                      className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                        checked
                          ? 'border-[#4f46c8] bg-[#c7c2f4]/10'
                          : 'border-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            checked
                              ? 'border-[#4f46c8] bg-[#4f46c8]'
                              : 'border-slate-300'
                          }`}
                        >
                          {checked && (
                            <Check size={11} className="text-white" />
                          )}
                        </span>
                        <span className="text-[12px] font-medium text-slate-700">
                          {topping.name}
                        </span>
                      </div>

                      <span className="text-[11px] font-semibold text-slate-500">
                        +{formatCurrency(topping.price)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {/* Notes */}
          <section>
            <h3 className="mb-2 text-[13px] font-bold text-[#25245f]">
              Catatan Pesanan
              <span className="ml-1 font-normal text-slate-400">
                (Opsional)
              </span>
            </h3>

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={150}
              rows={3}
              placeholder="Contoh: Jangan terlalu pedas, saus dipisah..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-[12px] outline-none transition focus:border-[#4f46c8] focus:bg-white"
            />
            <p className="mt-1 text-right text-[10px] text-slate-400">
              {notes.length}/150 karakter
            </p>
          </section>

          {/* Quantity */}
          <section className="flex items-center justify-between">
            <div>
              <h3 className="text-[13px] font-bold text-[#25245f]">
                Jumlah Pesanan
              </h3>
              <p className="mt-0.5 text-[10px] text-slate-400">
                Pilih jumlah produk
              </p>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-1.5">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              >
                <Minus size={15} />
              </button>

              <span className="min-w-5 text-center text-sm font-bold text-[#25245f]">
                {quantity}
              </span>

              <button
                type="button"
                onClick={() =>
                  setQuantity((value) =>
                    Math.min(product.stock || 99, value + 1)
                  )
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1d1d47] text-white transition hover:bg-[#342a91]"
              >
                <Plus size={15} />
              </button>
            </div>
          </section>

          {/* Add to cart */}
          <div className="border-t border-slate-100 pt-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[12px] font-medium text-slate-500">
                Total Pesanan
              </span>
              <span className="text-xl font-extrabold text-[#25245f]">
                {formatCurrency(totalPrice * quantity)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={added || !product.available}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d1d47] py-3.5 text-[12px] font-bold text-white shadow-lg shadow-[#1d1d47]/15 transition hover:bg-[#342a91] active:scale-[0.98] disabled:bg-emerald-600"
            >
              {!product.available ? (
                <>
                  <X size={17} />
                  Stok Habis
                </>
              ) : added ? (
                <>
                  <Check size={17} />
                  Berhasil Ditambahkan
                </>
              ) : (
                <>
                  <ShoppingCart size={17} />
                  Tambahkan ke Keranjang
                  <ArrowRight size={15} className="ml-1" />
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function MemberMenu() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [cartCount, setCartCount] = useState(0)
  const [activeCategory, setActiveCategory] = useState('Semua')
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false)
  const [notice, setNotice] = useState('')

  const loadProducts = async () => {
    setLoading(true)
    setLoadError('')

    try {
      const menus = await getMenus()
      setProducts(menus.map(toProduct))
    } catch (error) {
      setLoadError(error.message || 'Gagal memuat menu.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
    setCartCount(getCartCount())

    const handleCartUpdate = () => {
      setCartCount(getCartCount())
    }

    window.addEventListener(ORDER_EVENTS.cart, handleCartUpdate)

    return () => {
      window.removeEventListener(ORDER_EVENTS.cart, handleCartUpdate)
    }
  }, [])

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === 'Semua' ||
        product.category === activeCategory

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.description?.toLowerCase().includes(search.toLowerCase())

      const matchesFeatured =
        !showFeaturedOnly || product.featured

      return (
        product.listed &&
        matchesCategory &&
        matchesSearch &&
        matchesFeatured
      )
    })
  }, [products, activeCategory, search, showFeaturedOnly])

  const featuredProducts = products.filter(
    (product) => product.available && product.featured
  )

  const handleAddToCart = (product, options) => {
    const success = addToCart(product, options)

    if (success) {
      setCartCount(getCartCount())
      setNotice(`${product.name} berhasil ditambahkan ke keranjang.`)

      window.setTimeout(() => {
        setNotice('')
      }, 2800)

      return true
    }

    setNotice('Produk gagal ditambahkan. Silakan coba kembali.')

    return false
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-7 pb-10">

      {/* Header */}
      <section className="relative overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,#201670_0%,#2f209a_50%,#4327c6_100%)] px-6 py-8 text-white shadow-xl shadow-[#2f209a]/20 md:px-9 md:py-10">
        <div className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full bg-[#c7c2f4]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-[#c7c2f4]/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#c7c2f4]/25 bg-[#c7c2f4]/10 px-3 py-1.5">
              <Sparkles size={13} className="text-[#e6ca8a]" />
              <span className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#e6ca8a]">
                BIRONA Online Ordering
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              Temukan Menu Favoritmu
            </h1>

            <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-slate-300 md:text-[13px]">
              Pilih makanan dan minuman favoritmu. Nikmati pengalaman
              pemesanan yang lebih mudah langsung dari website BIRONA.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
              <span className="flex items-center gap-1.5">
                <Clock size={14} className="text-[#c7c2f4]" />
                Pemesanan praktis
              </span>
              <span className="flex items-center gap-1.5">
                <UtensilsCrossed size={14} className="text-[#c7c2f4]" />
                Menu pilihan
              </span>
            </div>
          </div>

          <Link
            to="/member/cart"
            className="flex min-w-[170px] items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur transition hover:bg-white/[0.14]"
          >
            <div>
              <p className="text-[10px] font-medium text-slate-300">
                Keranjang Saya
              </p>
              <p className="mt-1 text-lg font-bold text-white">
                {cartCount} Item
              </p>
            </div>

            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#c7c2f4] text-[#1d1d47]">
              <ShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#1d1d47] bg-red-500 px-1 text-[9px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </div>
          </Link>
        </div>
      </section>

      {/* Featured Products */}
      {featuredProducts.length > 0 && !search && activeCategory === 'Semua' && !showFeaturedOnly && (
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Star size={16} className="text-[#40369d]" fill="currentColor" />
                <span className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#40369d]">
                  Pilihan Spesial
                </span>
              </div>
              <h2 className="mt-1 text-xl font-bold text-[#25245f]">
                Menu Favorit
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.slice(0, 3).map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        </section>
      )}

      {/* Catalog */}
      <section>
        <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#40369d]">
              Explore Our Menu
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#25245f]">
              Semua Menu
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              Temukan pilihan menu yang sesuai dengan seleramu.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari menu..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-[12px] outline-none transition focus:border-[#4f46c8] sm:w-[220px]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowFeaturedOnly((value) => !value)}
              className={`flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-[11px] font-semibold transition ${
                showFeaturedOnly
                  ? 'border-[#4f46c8] bg-[#c7c2f4]/15 text-[#40369d]'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal size={15} />
              Best Seller
            </button>
          </div>
        </div>

        {/* Categories */}
        <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
          {['Semua', ...PRODUCT_CATEGORIES].map((category) => {
            const Icon = categoryIcons[category] || UtensilsCrossed
            const active = activeCategory === category

            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-[11px] font-semibold transition ${
                  active
                    ? 'border-transparent bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] text-white shadow-md shadow-[#4327c6]/20'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-transparent hover:bg-[linear-gradient(135deg,#201670_0%,#2f209a_50%,#4327c6_100%)] hover:text-white hover:shadow-md hover:shadow-[#4327c6]/20'
                }`}
              >
                <Icon size={14} />
                {category}
              </button>
            )
          })}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center text-[11px] text-slate-400">
            Memuat menu...
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-10 text-center">
            <p className="text-[11px] font-semibold text-red-600">{loadError}</p>
            <button
              type="button"
              onClick={loadProducts}
              className="mt-3 text-[11px] font-bold text-red-700 hover:underline"
            >
              Coba lagi
            </button>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
              <Search size={23} />
            </div>
            <h3 className="mt-4 text-sm font-bold text-[#25245f]">
              {products.length === 0 ? 'Belum Ada Menu' : 'Menu Tidak Ditemukan'}
            </h3>
            <p className="mt-1 text-[11px] text-slate-400">
              {products.length === 0
                ? 'Menu akan tampil di sini setelah diupload oleh karyawan atau manager.'
                : 'Coba kata kunci atau kategori yang berbeda.'}
            </p>
            {products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setActiveCategory('Semua')
                  setShowFeaturedOnly(false)
                }}
                className="mt-4 text-[11px] font-bold text-[#40369d] hover:underline"
              >
                Reset Filter
              </button>
            )}
          </div>
        )}
      </section>

      {/* Bottom Cart Banner */}
      {cartCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="sticky bottom-20 z-20 flex items-center justify-between gap-4 rounded-2xl border border-[#c7c2f4]/20 bg-[linear-gradient(180deg,#201670_0%,#2f209a_50%,#4327c6_100%)] p-4 text-white shadow-2xl shadow-[#2f209a]/20 lg:bottom-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c7c2f4] text-[#1d1d47]">
              <ShoppingCart size={19} />
            </div>
            <div>
              <p className="text-[12px] font-bold">
                {cartCount} item di keranjang
              </p>
              <p className="mt-0.5 text-[10px] text-slate-300">
                Pesananmu siap dilanjutkan
              </p>
            </div>
          </div>

          <Link
            to="/member/cart"
            className="flex items-center gap-2 rounded-xl bg-[#c7c2f4] px-4 py-3 text-[11px] font-bold text-[#1d1d47] transition hover:bg-[#d8d4fa]"
          >
            Lihat Keranjang
            <ArrowRight size={15} />
          </Link>
        </motion.div>
      )}

      {/* Notification */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 15, x: 15 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-24 right-4 z-[120] flex max-w-[calc(100vw-32px)] items-center gap-3 rounded-xl border border-emerald-100 bg-white px-4 py-3.5 shadow-xl lg:bottom-6 lg:right-6 lg:max-w-[calc(100vw-48px)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Check size={17} />
            </span>
            <p className="text-[11px] font-semibold text-slate-700">
              {notice}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <ProductModal
            product={selectedProduct}
            onClose={() => setSelectedProduct(null)}
            onAdd={handleAddToCart}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
