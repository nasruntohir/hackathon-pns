
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ImagePlus,
  Package,
  Utensils,
  Coffee,
  Sparkles,
  CheckCircle2,
  Eye,
  EyeOff,
  Save,
  Tags,
  RefreshCw,
} from 'lucide-react'

import {
  PRODUCT_CATEGORIES,
  ORDER_EVENTS,
  getProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  formatCurrency,
} from '../../utils/ordering'

const emptyForm = {
  name: '',
  category: 'Makanan',
  description: '',
  price: '',
  image: '',
  available: true,
  featured: false,
  variants: 'Regular:0\nLarge:10000',
  toppings: 'Telur:5000\nExtra Sambal:3000',
}

function parseOptions(value) {
  return value
    .split('\n')
    .map((line) => {
      const separatorIndex = line.lastIndexOf(':')
      if (separatorIndex === -1) return null

      const name = line.slice(0, separatorIndex).trim()
      const price = Number(
        line.slice(separatorIndex + 1).trim()
      )

      if (!name || !Number.isFinite(price) || price < 0) {
        return null
      }

      return { name, price }
    })
    .filter(Boolean)
}

function optionsToText(options = []) {
  return options
    .map((option) => `${option.name}:${option.price}`)
    .join('\n')
}

function getCategoryIcon(category) {
  if (category === 'Minuman') return Coffee
  if (category === 'Snack') return Sparkles
  if (category === 'Dessert') return Tags
  return Utensils
}

function ProductModal({ product, onClose, onSave }) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        category: product.category || 'Makanan',
        description: product.description || '',
        price: String(product.price ?? ''),
        image: product.image || '',
        available: product.available ?? true,
        featured: product.featured ?? false,
        variants: optionsToText(product.variants),
        toppings: optionsToText(product.toppings),
      })
    } else {
      setForm(emptyForm)
    }
  }, [product])

  const setField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    const price = Number(form.price)

    if (!form.name.trim()) {
      setError('Nama produk wajib diisi.')
      return
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError('Harga produk harus lebih dari 0.')
      return
    }

    if (!form.image.trim()) {
      setError('Masukkan URL gambar produk.')
      return
    }

    const variants = parseOptions(form.variants)
    const toppings = parseOptions(form.toppings)

    if (form.variants.trim() && !variants.length) {
      setError('Format varian tidak valid. Gunakan format Nama:Harga.')
      return
    }

    if (form.toppings.trim() && !toppings.length) {
      setError('Format topping tidak valid. Gunakan format Nama:Harga.')
      return
    }

    setSaving(true)

    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      price,
      image: form.image.trim(),
      available: form.available,
      featured: form.featured,
      variants,
      toppings,
    }

    const success = onSave(payload)

    setSaving(false)

    if (success) {
      onClose()
    } else {
      setError('Produk gagal disimpan. Periksa kapasitas penyimpanan browser.')
    }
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
        className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b18c45]">
              Product Management
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#102b50]">
              {product ? 'Edit Produk' : 'Tambah Produk Baru'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[70vh] space-y-5 overflow-y-auto p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Nama Produk *
                </label>
                <input
                  value={form.name}
                  onChange={(event) => setField('name', event.target.value)}
                  placeholder="Contoh: Signature Chicken Rice"
                  className="h-11 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none transition focus:border-[#b18c45]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Kategori *
                </label>
                <select
                  value={form.category}
                  onChange={(event) => setField('category', event.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#b18c45]"
                >
                  {PRODUCT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Harga Dasar (Rp) *
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.price}
                  onChange={(event) => setField('price', event.target.value)}
                  placeholder="35000"
                  className="h-11 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-[#b18c45]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) => setField('description', event.target.value)}
                  placeholder="Jelaskan produk secara singkat..."
                  className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#b18c45]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  URL Gambar Produk *
                </label>
                <div className="relative">
                  <ImagePlus
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={form.image}
                    onChange={(event) => setField('image', event.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-4 text-sm outline-none focus:border-[#b18c45]"
                  />
                </div>

                {form.image && (
                  <div className="mt-3 h-40 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <img
                      src={form.image}
                      alt="Preview produk"
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  </div>
                )}
                <p className="mt-2 text-[10px] text-slate-400">
                  Gunakan URL gambar publik yang dapat diakses browser.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Varian Produk
                </label>
                <textarea
                  rows={5}
                  value={form.variants}
                  onChange={(event) => setField('variants', event.target.value)}
                  placeholder={'Regular:0\nLarge:10000'}
                  className="w-full resize-none rounded-xl border border-slate-200 p-3 font-mono text-xs outline-none focus:border-[#b18c45]"
                />
                <p className="mt-1.5 text-[10px] text-slate-400">
                  Satu baris per varian. Format: Nama:Harga
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Topping Tambahan
                </label>
                <textarea
                  rows={5}
                  value={form.toppings}
                  onChange={(event) => setField('toppings', event.target.value)}
                  placeholder={'Telur:5000\nExtra Sambal:3000'}
                  className="w-full resize-none rounded-xl border border-slate-200 p-3 font-mono text-xs outline-none focus:border-[#b18c45]"
                />
                <p className="mt-1.5 text-[10px] text-slate-400">
                  Satu baris per topping. Format: Nama:Harga
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-xs font-bold text-[#102b50]">
                    Produk Tersedia
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Tampilkan di katalog Member
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(event) => setField('available', event.target.checked)}
                  className="h-4 w-4 accent-[#102b50]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-xs font-bold text-[#102b50]">
                    Produk Unggulan
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Tandai sebagai rekomendasi
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(event) => setField('featured', event.target.checked)}
                  className="h-4 w-4 accent-[#102b50]"
                />
              </label>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-600">
                {error}
              </div>
            )}
          </div>

          <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 transition hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#102b50] text-xs font-bold text-white transition hover:bg-[#193c68] disabled:opacity-60"
            >
              <Save size={15} />
              {saving ? 'Menyimpan...' : 'Simpan Produk'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}

export default function ManagerMenu() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('Semua')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [notice, setNotice] = useState('')

  const loadProducts = () => {
    setProducts(getProducts())
  }

  useEffect(() => {
    loadProducts()

    const handleUpdate = () => loadProducts()

    window.addEventListener(ORDER_EVENTS.products, handleUpdate)

    return () => {
      window.removeEventListener(ORDER_EVENTS.products, handleUpdate)
    }
  }, [])

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        categoryFilter === 'Semua' ||
        product.category === categoryFilter

      const keyword = search.toLowerCase().trim()

      const matchesSearch =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.id.toLowerCase().includes(keyword)

      return matchesCategory && matchesSearch
    })
  }, [products, categoryFilter, search])

  const availableCount = products.filter(
    (product) => product.available
  ).length

  const handleSave = (payload) => {
    const success = selectedProduct
      ? updateProduct(selectedProduct.id, payload)
      : Boolean(addProduct(payload))

    if (success) {
      loadProducts()
      setModalOpen(false)
      setSelectedProduct(null)
      setNotice(
        selectedProduct
          ? 'Produk berhasil diperbarui.'
          : 'Produk baru berhasil ditambahkan.'
      )
      window.setTimeout(() => setNotice(''), 3000)
      return true
    }

    return false
  }

  const handleEdit = (product) => {
    setSelectedProduct(product)
    setModalOpen(true)
  }

  const handleAdd = () => {
    setSelectedProduct(null)
    setModalOpen(true)
  }

  const handleDelete = (product) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus "${product.name}" dari katalog?`
    )

    if (!confirmed) return

    const success = deleteProduct(product.id)

    if (success) {
      loadProducts()
      setNotice('Produk berhasil dihapus.')
      window.setTimeout(() => setNotice(''), 3000)
    }
  }

  const handleToggleAvailability = (product) => {
    const success = updateProduct(product.id, {
      available: !product.available,
    })

    if (success) {
      loadProducts()
      setNotice(
        product.available
          ? 'Produk berhasil dinonaktifkan.'
          : 'Produk berhasil diaktifkan.'
      )
      window.setTimeout(() => setNotice(''), 3000)
    }
  }

  return (
    <div className="space-y-7">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#b18c45]">
            Catalog Administration
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#102b50] sm:text-3xl">
            Manajemen Menu
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-500">
            Kelola katalog makanan dan minuman yang tersedia untuk pemesanan online BIRONA.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#102b50] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#193c68]"
        >
          <Plus size={17} />
          Tambah Produk
        </button>
      </motion.section>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700"
          >
            <CheckCircle2 size={16} />
            {notice}
          </motion.div>
        )}
      </AnimatePresence>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: 'Total Produk',
            value: products.length,
            icon: Package,
            color: 'bg-blue-50 text-blue-700',
          },
          {
            label: 'Produk Tersedia',
            value: availableCount,
            icon: CheckCircle2,
            color: 'bg-emerald-50 text-emerald-700',
          },
          {
            label: 'Tidak Tersedia',
            value: products.length - availableCount,
            icon: EyeOff,
            color: 'bg-amber-50 text-amber-700',
          },
        ].map((item, index) => {
          const Icon = item.icon

          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {item.label}
                </p>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon size={19} />
                </div>
              </div>
              <p className="mt-4 text-3xl font-extrabold text-[#102b50]">
                {item.value}
              </p>
            </motion.div>
          )
        })}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#102b50]">
              Katalog Produk
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              Cari produk atau pilih kategori untuk mempersempit daftar.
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
              placeholder="Cari nama atau ID produk..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-xs outline-none transition focus:border-[#b18c45] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {['Semua', ...PRODUCT_CATEGORIES].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category)}
              className={`rounded-lg px-4 py-2.5 text-[11px] font-bold transition ${
                categoryFilter === category
                  ? 'bg-[#102b50] text-white'
                  : 'border border-slate-200 bg-white text-slate-500 hover:border-[#d7b56d] hover:text-[#102b50]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#102b50]">
            Daftar Produk
          </h2>
          <button
            type="button"
            onClick={loadProducts}
            className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 transition hover:text-[#102b50]"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product, index) => {
              const CategoryIcon = getCategoryIcon(product.category)

              return (
                <motion.article
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.025 }}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="relative h-48 overflow-hidden bg-slate-100">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />

                    <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold text-[#102b50] shadow-sm">
                        {product.category}
                      </span>

                      {product.featured && (
                        <span className="flex items-center gap-1 rounded-full bg-[#d7b56d] px-3 py-1.5 text-[10px] font-bold text-[#102b50] shadow-sm">
                          <Sparkles size={11} />
                          Unggulan
                        </span>
                      )}
                    </div>

                    <span
                      className={`absolute right-3 top-3 rounded-full px-3 py-1.5 text-[10px] font-bold shadow-sm ${
                        product.available
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-600'
                      }`}
                    >
                      {product.available ? 'Tersedia' : 'Tidak Tersedia'}
                    </span>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold text-slate-400">
                          {product.id}
                        </p>
                        <h3 className="mt-1 truncate text-sm font-bold text-[#102b50]">
                          {product.name}
                        </h3>
                      </div>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-[#b18c45]">
                        <CategoryIcon size={17} />
                      </div>
                    </div>

                    <p className="mt-2 min-h-9 text-[11px] leading-relaxed text-slate-500">
                      {product.description || 'Tidak ada deskripsi produk.'}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-[10px] text-slate-400">
                          Harga mulai dari
                        </p>
                        <p className="mt-1 text-base font-extrabold text-[#102b50]">
                          {formatCurrency(product.price)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-[10px] text-slate-400">
                          Opsi tambahan
                        </p>
                        <p className="mt-1 text-xs font-bold text-slate-600">
                          {(product.variants || []).length} Varian · {(product.toppings || []).length} Topping
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(product)}
                        className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-[10px] font-bold text-[#102b50] transition hover:border-[#d7b56d] hover:bg-amber-50"
                      >
                        <Pencil size={13} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(product)}
                        className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50"
                      >
                        {product.available ? (
                          <EyeOff size={13} />
                        ) : (
                          <Eye size={13} />
                        )}
                        {product.available ? 'Nonaktif' : 'Aktifkan'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(product)}
                        className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-red-100 text-[10px] font-bold text-red-500 transition hover:bg-red-50"
                      >
                        <Trash2 size={13} />
                        Hapus
                      </button>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Package size={25} />
            </div>
            <h3 className="mt-4 text-sm font-bold text-[#102b50]">
              Produk tidak ditemukan
            </h3>
            <p className="mt-2 text-xs text-slate-400">
              Coba ubah kata kunci pencarian atau kategori.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setCategoryFilter('Semua')
              }}
              className="mt-4 text-xs font-bold text-[#a47e37]"
            >
              Reset filter
            </button>
          </div>
        )}
      </section>

      <AnimatePresence>
        {modalOpen && (
          <ProductModal
            product={selectedProduct}
            onClose={() => {
              setModalOpen(false)
              setSelectedProduct(null)
            }}
            onSave={handleSave}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
