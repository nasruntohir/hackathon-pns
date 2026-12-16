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
  Boxes,
} from 'lucide-react'

import { PRODUCT_CATEGORIES, formatCurrency } from '../../utils/ordering'
import {
  getMenus,
  createMenu,
  updateMenu,
  deleteMenu,
} from '../service/menuService'
import { getInventory } from '../service/stockService'
import { getErrorMessage } from '../service/api'

const emptyIngredient = { material_id: '', qty: '' }

const emptyForm = {
  name: '',
  category: 'Makanan',
  description: '',
  price: '',
  stock: '',
  image: '',
  available: true,
  featured: false,
  ingredients: [{ ...emptyIngredient }],
}

function getCategoryIcon(category) {
  if (category === 'Minuman') return Coffee
  if (category === 'Snack') return Sparkles
  if (category === 'Dessert') return Tags
  return Utensils
}

// Ubah menu dari backend ke bentuk yang dipakai kartu produk.
function toProduct(menu) {
  return {
    id: menu.id,
    name: menu.name || 'Tanpa nama',
    category: menu.category || 'Makanan',
    description: menu.description || '',
    price: Number(menu.price) || 0,
    stock: Number(menu.stock) || 0,
    image: menu.image_url || '',
    available: menu.is_available !== false,
    featured: Boolean(menu.featured),
    ingredients: Array.isArray(menu.ingredients) ? menu.ingredients : [],
  }
}

const MAX_IMAGE_SIZE = 4 * 1024 * 1024

// Ubah file foto menjadi data URL terkompresi agar bisa dikirim
// bersama data menu dan tampil di halaman member.
function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, atau WebP).'))
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      reject(new Error('Ukuran gambar maksimal 4MB.'))
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      const image = new Image()

      image.onload = () => {
        const maxDimension = 900
        const scale = Math.min(
          1,
          maxDimension / Math.max(image.width, image.height),
        )
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(Math.round(image.width * scale), 1)
        canvas.height = Math.max(Math.round(image.height * scale), 1)

        const context = canvas.getContext('2d')
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.8))
      }

      image.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'))
      image.src = reader.result
    }

    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(file)
  })
}

function ProductModal({ product, materials, onClose, onSave }) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        category: product.category || 'Makanan',
        description: product.description || '',
        price: String(product.price ?? ''),
        stock: String(product.stock ?? ''),
        image: product.image || '',
        available: product.available ?? true,
        featured: product.featured ?? false,
        ingredients: product.ingredients?.length
          ? product.ingredients.map((ingredient) => ({
              material_id: ingredient.material_id || '',
              qty: String(ingredient.qty ?? ''),
            }))
          : [{ ...emptyIngredient }],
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

  const setIngredient = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      ingredients: previous.ingredients.map((ingredient, position) =>
        position === index ? { ...ingredient, [field]: value } : ingredient
      ),
    }))
  }

  const addIngredient = () => {
    setForm((previous) => ({
      ...previous,
      ingredients: [...previous.ingredients, { ...emptyIngredient }],
    }))
  }

  const removeIngredient = (index) => {
    setForm((previous) => ({
      ...previous,
      ingredients:
        previous.ingredients.length > 1
          ? previous.ingredients.filter((_, position) => position !== index)
          : [{ ...emptyIngredient }],
    }))
  }

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    setError('')
    setUploading(true)

    try {
      const dataUrl = await readImageFile(file)
      setField('image', dataUrl)
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const price = Number(form.price)
    const stock = Number(form.stock)

    if (!form.name.trim()) {
      setError('Nama produk wajib diisi.')
      return
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError('Harga produk harus lebih dari 0.')
      return
    }

    if (
      form.stock === '' ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setError('Jumlah pcs harus bilangan bulat 0 atau lebih.')
      return
    }

    if (!form.image.trim()) {
      setError('Upload foto produk dari galeri atau tempel URL gambar.')
      return
    }

    const ingredients = form.ingredients
      .filter(
        (ingredient) =>
          ingredient.material_id || String(ingredient.qty).trim()
      )
      .map((ingredient) => ({
        material_id: ingredient.material_id,
        qty: Number(ingredient.qty),
      }))

    if (!ingredients.length) {
      setError('Tambahkan minimal 1 bahan baku untuk menu.')
      return
    }

    if (
      ingredients.some(
        (ingredient) =>
          !ingredient.material_id ||
          !Number.isFinite(ingredient.qty) ||
          ingredient.qty <= 0
      )
    ) {
      setError('Lengkapi pilihan bahan baku dan jumlahnya.')
      return
    }

    setSaving(true)

    try {
      await onSave({
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim(),
        price,
        stock,
        image_url: form.image.trim(),
        is_available: form.available,
        featured: form.featured,
        ingredients,
      })
      onClose()
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    } finally {
      setSaving(false)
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
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#40369d]">
              Product Management
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#1d1d47]">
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
                  className="h-11 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none transition focus:border-[#40369d]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Kategori *
                </label>
                <select
                  value={form.category}
                  onChange={(event) => setField('category', event.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#40369d]"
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
                  Harga (Rp) *
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.price}
                  onChange={(event) => setField('price', event.target.value)}
                  placeholder="35000"
                  className="h-11 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-[#40369d]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Jumlah Pcs *
                </label>
                <div className="relative">
                  <Boxes
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(event) => setField('stock', event.target.value)}
                    placeholder="20"
                    className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-4 text-sm outline-none focus:border-[#40369d]"
                  />
                </div>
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
                  className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#40369d]"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-600">
                    Bahan Baku Menu *
                  </label>

                  <button
                    type="button"
                    onClick={addIngredient}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold text-[#40369d] transition hover:bg-slate-50"
                  >
                    <Plus size={12} />
                    Tambah Bahan
                  </button>
                </div>

                {materials.length === 0 ? (
                  <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-[10px] leading-relaxed text-amber-700">
                    Belum ada bahan baku. Tambahkan dulu di halaman Input Stok
                    agar bisa dipakai pada menu.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {form.ingredients.map((ingredient, index) => (
                      <div key={index} className="flex gap-2">
                        <select
                          value={ingredient.material_id}
                          onChange={(event) =>
                            setIngredient(index, 'material_id', event.target.value)
                          }
                          className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-[#40369d]"
                        >
                          <option value="">Pilih bahan baku</option>
                          {materials.map((material) => (
                            <option key={material.id} value={material.id}>
                              {material.name} ({material.unit}) · sisa{' '}
                              {material.quantity}
                            </option>
                          ))}
                        </select>

                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={ingredient.qty}
                          onChange={(event) =>
                            setIngredient(index, 'qty', event.target.value)
                          }
                          placeholder="Qty"
                          className="h-11 w-24 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-[#40369d]"
                        />

                        <button
                          type="button"
                          onClick={() => removeIngredient(index)}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:bg-slate-50"
                          aria-label="Hapus bahan"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="mt-2 text-[10px] text-slate-400">
                  Stok bahan baku otomatis berkurang setiap menu ini dipesan.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Foto Produk *
                </label>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#b9b3ee] bg-[#f7f6ff] px-4 text-xs font-bold text-[#40369d] transition hover:bg-[#efedff]">
                    <ImagePlus size={16} />
                    {uploading ? 'Memproses foto...' : 'Upload dari Galeri'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>

                  <span className="text-[10px] text-slate-400">
                    atau tempel URL gambar di bawah
                  </span>
                </div>

                <div className="relative mt-2">
                  <ImagePlus
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={form.image}
                    onChange={(event) => setField('image', event.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-4 text-sm outline-none focus:border-[#40369d]"
                  />
                </div>

                {form.image && (
                  <div className="relative mt-3 h-40 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <img
                      src={form.image}
                      alt="Preview produk"
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setField('image', '')}
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow hover:bg-white"
                      aria-label="Hapus foto"
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}
                <p className="mt-2 text-[10px] text-slate-400">
                  Foto akan tampil di halaman menu member. Format JPG/PNG, maksimal 4MB.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[#1d1d47]">
                    Tersedia
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Tampil di halaman member
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(event) => setField('available', event.target.checked)}
                  className="h-4 w-4 accent-[#1d1d47]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[#1d1d47]">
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
                  className="h-4 w-4 accent-[#1d1d47]"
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
              disabled={saving || uploading}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1d1d47] text-xs font-bold text-white transition hover:bg-[#342a91] disabled:opacity-60"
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
  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('Semua')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [notice, setNotice] = useState('')

  const showNotice = (message) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3000)
  }

  const loadProducts = async () => {
    setLoading(true)
    setLoadError('')

    try {
      const [menus, stock] = await Promise.all([
        getMenus(),
        getInventory({ kind: 'bahan' }).catch(() => []),
      ])
      setProducts(menus.map(toProduct))
      setMaterials(stock)
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  const filteredProducts = useMemo(() => {
    const keyword = search.toLowerCase().trim()

    return products.filter((product) => {
      const matchesCategory =
        categoryFilter === 'Semua' || product.category === categoryFilter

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

  const handleSave = async (payload) => {
    if (selectedProduct) {
      await updateMenu(selectedProduct.id, payload)
    } else {
      await createMenu(payload)
    }

    await loadProducts()
    showNotice(
      selectedProduct
        ? 'Produk berhasil diperbarui.'
        : 'Produk baru berhasil ditambahkan.'
    )
  }

  const handleEdit = (product) => {
    setSelectedProduct(product)
    setModalOpen(true)
  }

  const handleAdd = () => {
    setSelectedProduct(null)
    setModalOpen(true)
  }

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus "${product.name}" dari katalog?`
    )

    if (!confirmed) return

    try {
      await deleteMenu(product.id)
      await loadProducts()
      showNotice('Produk berhasil dihapus.')
    } catch (error) {
      showNotice(getErrorMessage(error))
    }
  }

  const handleToggleAvailability = async (product) => {
    try {
      await updateMenu(product.id, { is_available: !product.available })
      await loadProducts()
      showNotice(
        product.available
          ? 'Produk berhasil dinonaktifkan.'
          : 'Produk berhasil diaktifkan.'
      )
    } catch (error) {
      showNotice(getErrorMessage(error))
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
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#40369d]">
            Catalog Administration
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#1d1d47] sm:text-3xl">
            Manajemen Menu
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-500">
            Kelola katalog makanan dan minuman yang tersedia untuk pemesanan online BIRONA.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1d1d47] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#342a91]"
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

      {loadError && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
          {loadError}
        </div>
      )}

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
              <p className="mt-4 text-3xl font-extrabold text-[#1d1d47]">
                {item.value}
              </p>
            </motion.div>
          )
        })}
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#1d1d47]">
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
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-xs outline-none transition focus:border-[#40369d] focus:bg-white"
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
                  ? 'bg-[#1d1d47] text-white'
                  : 'border border-slate-200 bg-white text-slate-500 hover:border-[#c7c2f4] hover:text-[#1d1d47]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1d1d47]">
            Daftar Produk
          </h2>
          <button
            type="button"
            onClick={loadProducts}
            className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 transition hover:text-[#1d1d47]"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center text-xs text-slate-400">
            Memuat katalog produk...
          </div>
        ) : filteredProducts.length > 0 ? (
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
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <ImagePlus size={34} />
                      </div>
                    )}

                    <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold text-[#1d1d47] shadow-sm">
                        {product.category}
                      </span>

                      {product.featured && (
                        <span className="flex items-center gap-1 rounded-full bg-[#c7c2f4] px-3 py-1.5 text-[10px] font-bold text-[#1d1d47] shadow-sm">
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
                        <p className="truncate text-[10px] font-semibold text-slate-400">
                          {product.id}
                        </p>
                        <h3 className="mt-1 truncate text-sm font-bold text-[#1d1d47]">
                          {product.name}
                        </h3>
                      </div>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-[#40369d]">
                        <CategoryIcon size={17} />
                      </div>
                    </div>

                    <p className="mt-2 min-h-9 text-[11px] leading-relaxed text-slate-500">
                      {product.description || 'Tidak ada deskripsi produk.'}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-[10px] text-slate-400">
                          Harga
                        </p>
                        <p className="mt-1 text-base font-extrabold text-[#1d1d47]">
                          {formatCurrency(product.price)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-[10px] text-slate-400">
                          Stok porsi
                        </p>
                        <p className="mt-1 text-xs font-bold text-slate-600">
                          {product.stock} pcs
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(product)}
                        className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-[10px] font-bold text-[#1d1d47] transition hover:border-[#c7c2f4] hover:bg-[#c7c2f4]/10"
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
            <h3 className="mt-4 text-sm font-bold text-[#1d1d47]">
              Belum ada produk
            </h3>
            <p className="mt-2 text-xs text-slate-400">
              Tambahkan menu pertama Anda agar muncul di halaman member.
            </p>
            <button
              type="button"
              onClick={handleAdd}
              className="mt-4 text-xs font-bold text-[#40369d] hover:text-[#1d1d47]"
            >
              Tambah Produk
            </button>
          </div>
        )}
      </section>

      <AnimatePresence>
        {modalOpen && (
          <ProductModal
            product={selectedProduct}
            materials={materials}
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
