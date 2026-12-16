import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  Archive,
  Boxes,
  CheckCircle2,
  Download,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'

import {
  adjustInventory,
  createInventory,
  deleteInventory,
  getInventory,
  updateInventory,
} from '../service/stockService'
import {
  exportRowsToExcel,
  formatNumber,
  formatRupiah,
} from '../../utils/exportExcel'

const KIND_LABEL = {
  bahan: 'Bahan Baku',
}

const UNITS = {
  bahan: ['kg', 'gram', 'liter', 'ml', 'pcs', 'pack', 'dus', 'ikat'],
}

const EMPTY_FORM = {
  name: '',
  category: '',
  unit: 'pcs',
  quantity: '',
  minimum: '',
  unit_cost: '',
}

const inputCls =
  'h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none transition focus:border-[#4f46c8] focus:bg-white'

const cardCls =
  'rounded-[22px] border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(28,20,99,0.07)]'

function statusMeta(item) {
  if (item.status === 'empty') {
    return {
      label: 'Habis',
      className: 'bg-red-50 text-red-600 border-red-100',
    }
  }

  if (item.status === 'low') {
    return {
      label: 'Menipis',
      className: 'bg-amber-50 text-amber-700 border-amber-100',
    }
  }

  return {
    label: 'Aman',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  }
}

export default function InventoryWorkspace({ role = 'manager', mode = 'view' }) {
  const canManage = role === 'manager'
  const isInput = mode === 'input'
  const [items, setItems] = useState([])
  const kind = 'bahan'
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [search, setSearch] = useState('')
  const [lowOnly, setLowOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    setLoading(true)
    setError('')

    try {
      const data = await getInventory()
      setItems(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()

    return items
      .filter((item) => item.kind === kind)
      .filter((item) => !lowOnly || item.status !== 'safe')
      .filter(
        (item) =>
          !query ||
          item.name.toLowerCase().includes(query) ||
          String(item.category || '').toLowerCase().includes(query),
      )
  }, [items, kind, lowOnly, search])

  const stats = useMemo(() => {
    const bahan = items.filter((item) => item.kind === 'bahan')
    const low = items.filter((item) => item.status !== 'safe')
    const value = items.reduce(
      (sum, item) => sum + Number(item.stock_value || 0),
      0,
    )

    return [
      {
        label: 'Total Bahan',
        value: bahan.length,
        suffix: 'bahan',
        icon: Boxes,
        tone: 'bg-[#eef1ff] text-[#3d32a5]',
      },
      {
        label: 'Stok Menipis',
        value: low.length,
        suffix: 'perlu restock',
        icon: AlertTriangle,
        tone: 'bg-amber-50 text-amber-700',
      },
      {
        label: 'Nilai Persediaan',
        value: formatRupiah(value),
        suffix: '',
        icon: Wallet,
        tone: 'bg-emerald-50 text-emerald-700',
      },
    ]
  }, [items])

  function setField(key, value) {
    setForm((state) => ({ ...state, [key]: value }))
  }

  function resetForm() {
    setForm({ ...EMPTY_FORM, unit: UNITS[kind][0] })
    setEditingId(null)
    setError('')
  }

  function handleEdit(item) {
    setEditingId(item.id)
    setForm({
      name: item.name,
      category: item.category || '',
      unit: item.unit,
      quantity: String(item.quantity),
      minimum: String(item.minimum),
      unit_cost: String(item.unit_cost),
    })
    setError('')
    window.scrollTo({ top: 220, behavior: 'smooth' })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!form.name.trim()) {
      setError('Nama wajib diisi.')
      return
    }

    const payload = {
      kind,
      name: form.name.trim(),
      category: form.category.trim(),
      unit: form.unit,
      quantity: Number(form.quantity) || 0,
      minimum: Number(form.minimum) || 0,
      unit_cost: Number(form.unit_cost) || 0,
    }

    if (payload.minimum < 0 || payload.quantity < 0 || payload.unit_cost < 0) {
      setError('Jumlah, minimum, dan harga tidak boleh negatif.')
      return
    }

    setSaving(true)

    try {
      if (editingId) {
        await updateInventory(editingId, payload)
        setNotice('Stok berhasil diperbarui.')
      } else {
        await createInventory(payload)
        setNotice(
          `${KIND_LABEL[kind]} baru berhasil ditambahkan.`,
        )
      }

      resetForm()
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleAdjust(item, delta) {
    setError('')

    try {
      await adjustInventory(item.id, delta, 'Penyesuaian cepat')
      setNotice(`Stok ${item.name} berhasil disesuaikan.`)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(item) {
    if (!canManage) return

    if (!window.confirm(`Hapus ${item.name} dari daftar stok?`)) return

    setError('')

    try {
      await deleteInventory(item.id)
      setNotice(`${item.name} berhasil dihapus.`)
      if (editingId === item.id) resetForm()
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  function handleExport() {
    if (!filtered.length) return

    exportRowsToExcel(filtered, {
      sheetName: KIND_LABEL[kind],
      fileName: `stok-${kind}-${new Date().toISOString().slice(0, 10)}`,
      columns: [
        { label: 'Nama', key: 'name', width: 26 },
        { label: 'Kategori', key: 'category', width: 16 },
        { label: 'Satuan', key: 'unit', width: 10 },
        { label: 'Stok', key: 'quantity', width: 12 },
        { label: 'Minimum', key: 'minimum', width: 12 },
        {
          label: 'Status',
          value: (row) => statusMeta(row).label,
          width: 12,
        },
        {
          label: 'Harga Satuan',
          value: (row) => row.unit_cost,
          width: 16,
        },
        {
          label: 'Nilai Stok',
          value: (row) => row.stock_value,
          width: 16,
        },
      ],
    })
  }

  return (
    <div className="space-y-5">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${cardCls} overflow-hidden`}
      >
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border-4 border-[#eef1ff] bg-[#e7eaff] text-[#3d32a5]">
              {isInput ? <PackagePlus size={23} /> : <Archive size={23} />}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7774a8]">
                Pengelolaan Persediaan
              </p>
              <h1 className="mt-1 text-xl font-bold text-[#1d1d47]">
                {isInput ? 'Input Stok' : 'Lihat Stok'}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                {isInput
                  ? 'Masukkan stok bahan baku secara manual, lengkap dengan minimum stok.'
                  : 'Pantau jumlah stok, status menipis, dan nilai persediaan. Penambahan stok dilakukan di halaman Input Stok.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isInput && (
              <Link
                to={role === 'manager' ? '/manager/input-stock' : '/employee/input-stock'}
                className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#3d32a5] px-4 text-xs font-bold text-white transition hover:bg-[#342a91]"
              >
                <Plus size={15} />
                Tambah Stok
              </Link>
            )}
            <button
              type="button"
              onClick={handleExport}
              disabled={!filtered.length}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dcd9fa] bg-[#f5f4ff] px-4 text-xs font-bold text-[#40369d] transition hover:bg-[#eae8ff] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={15} />
              Export Data
            </button>
          </div>
        </div>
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
              {stat.suffix && (
                <p className="mt-1 text-[11px] text-slate-400">
                  {stat.suffix}
                </p>
              )}
            </motion.div>
          )
        })}
      </section>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={15} />
          {notice}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}

      <div className={`grid gap-5 ${isInput ? 'xl:grid-cols-[420px_1fr]' : ''}`}>
        {isInput && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={`${cardCls} h-fit p-5 sm:p-6`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#25245f]">
                {editingId ? 'Ubah Stok' : `Tambah ${KIND_LABEL[kind]}`}
              </h2>
              <p className="mt-1 text-[11px] text-slate-400">
                Input manual per bahan baku.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500"
                aria-label="Batal ubah"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Nama bahan
              </label>
              <input
                value={form.name}
                onChange={(event) => setField('name', event.target.value)}
                placeholder="Contoh: Ayam fillet"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Kategori
                </label>
                <input
                  value={form.category}
                  onChange={(event) => setField('category', event.target.value)}
                  placeholder="Contoh: Protein"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Satuan
                </label>
                <select
                  value={form.unit}
                  onChange={(event) => setField('unit', event.target.value)}
                  className={inputCls}
                >
                  {UNITS[kind].map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Jumlah stok
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.quantity}
                  onChange={(event) => setField('quantity', event.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Minimum stok
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={form.minimum}
                  onChange={(event) => setField('minimum', event.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Harga satuan
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.unit_cost}
                onChange={(event) => setField('unit_cost', event.target.value)}
                placeholder="0"
                className={inputCls}
              />
              <p className="mt-1 text-[10px] text-slate-400">
                Dipakai untuk nilai persediaan dan perhitungan HPP.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#3d32a5] text-sm font-bold text-white transition hover:bg-[#342a91] disabled:opacity-60"
            >
              {saving ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : editingId ? (
                <Save size={16} />
              ) : (
                <Plus size={16} />
              )}
              {saving
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan Perubahan'
                  : `Tambah ${KIND_LABEL[kind]}`}
            </button>
          </form>
        </motion.section>
        )}

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={`${cardCls} overflow-hidden`}
        >
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-sm font-bold text-[#25245f]">
                Daftar {KIND_LABEL[kind]}
              </h2>
              <p className="mt-1 text-[11px] text-slate-400">
                {filtered.length} data ditampilkan
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari nama / kategori..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-[#4f46c8] focus:bg-white sm:w-52"
                />
              </div>
              <button
                type="button"
                onClick={() => setLowOnly((value) => !value)}
                className={`h-9 rounded-xl border px-3 text-xs font-semibold transition ${
                  lowOnly
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                Stok menipis
              </button>
              <button
                type="button"
                onClick={load}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500"
                aria-label="Muat ulang"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3">Nama</th>
                  <th className="px-3 py-3">Satuan</th>
                  <th className="px-3 py-3 text-right">Stok</th>
                  <th className="px-3 py-3 text-right">Minimum</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Harga Satuan</th>
                  <th className="px-3 py-3 text-right">Nilai</th>
                  {isInput && <th className="px-5 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && (
                  <tr>
                    <td colSpan={isInput ? 8 : 7} className="px-5 py-10 text-center text-xs text-slate-400">
                      Memuat data stok...
                    </td>
                  </tr>
                )}

                {!loading && !filtered.length && (
                  <tr>
                    <td colSpan={isInput ? 8 : 7} className="px-5 py-10 text-center text-xs text-slate-400">
                      Belum ada data {KIND_LABEL[kind].toLowerCase()}.
                    </td>
                  </tr>
                )}

                {!loading &&
                  filtered.map((item) => {
                    const meta = statusMeta(item)

                    return (
                      <tr key={item.id} className="text-xs text-slate-600 hover:bg-slate-50/60">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-[#25245f]">{item.name}</p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {item.category || '-'}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">{item.unit}</td>
                        <td className="px-3 py-3.5 text-right font-bold text-[#25245f]">
                          {formatNumber(item.quantity, 2)}
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          {formatNumber(item.minimum, 2)}
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.className}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          {formatRupiah(item.unit_cost)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold">
                          {formatRupiah(item.stock_value)}
                        </td>
                        {isInput && (
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAdjust(item, -1)}
                              className="h-7 w-7 rounded-md border border-slate-200 bg-white text-sm font-bold text-slate-500 hover:bg-slate-50"
                              aria-label={`Kurangi stok ${item.name}`}
                            >
                              −
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdjust(item, 1)}
                              className="h-7 w-7 rounded-md border border-slate-200 bg-white text-sm font-bold text-slate-500 hover:bg-slate-50"
                              aria-label={`Tambah stok ${item.name}`}
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(item)}
                              className="flex h-7 w-7 items-center justify-center rounded-md border border-[#3b3fa8] bg-[#eef1ff] text-[#3b3fa8]"
                              aria-label={`Ubah ${item.name}`}
                            >
                              <Pencil size={13} />
                            </button>
                            {canManage && (
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-red-500 bg-red-50 text-red-600"
                                aria-label={`Hapus ${item.name}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                        )}
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </motion.section>
      </div>
    </div>
  )
}
