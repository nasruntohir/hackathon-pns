import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight, Clipboard, List, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { getToken } from '../auth/birona-auth'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const PAGE_SIZE = 5

async function sopRequest(path, options = {}) {
  const token = getToken()
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || result.success === false) {
    throw new Error(result.message || 'Terjadi kesalahan pada server.')
  }
  return result
}

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

const EMPTY_FORM = {
  title: '',
  category: 'Shift pagi',
  content: '',
  last_updated: '',
}

export default function SOPPage({ manager = false }) {
  const [sops, setSops] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  async function loadSops() {
    setLoading(true)
    setError('')
    try {
      const result = await sopRequest('/api/sop', { method: 'GET' })
      setSops(Array.isArray(result.data) ? result.data : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSops()
  }, [])

  const categories = useMemo(
    () => ['Semua', ...Array.from(new Set(sops.map((item) => item.category).filter(Boolean)))],
    [sops],
  )

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return sops.filter((item) => {
      const matchesSearch =
        !keyword ||
        String(item.title || '').toLowerCase().includes(keyword) ||
        String(item.category || '').toLowerCase().includes(keyword) ||
        String(item.content || '').toLowerCase().includes(keyword)
      const matchesCategory = category === 'all' || item.category === category
      return matchesSearch && matchesCategory
    })
  }, [sops, search, category])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage)
  }, [page, currentPage])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError('')
    setNotice('')
    if (!manager) setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openEdit(item) {
    setEditing(item)
    setForm({
      title: item.title || '',
      category: item.category || 'Shift pagi',
      content: item.content || '',
      last_updated: item.last_updated || '',
    })
    setError('')
    setNotice('')
    if (!manager) {
      setFormOpen(true)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setEditing(null)
  }

  async function submitForm(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      if (!form.title.trim()) throw new Error('Nama SOP wajib diisi.')
      if (!form.category.trim()) throw new Error('Kategori wajib diisi.')

      const body = JSON.stringify({
        title: form.title.trim(),
        category: form.category.trim(),
        content: form.content.trim(),
        last_updated: form.last_updated || null,
      })

      let result
      if (editing) {
        result = await sopRequest(`/api/sop/${editing.id}`, { method: 'PATCH', body })
        setSops((items) => items.map((item) => (item.id === editing.id ? result.data : item)))
        setNotice('SOP berhasil diperbarui.')
      } else {
        result = await sopRequest('/api/sop', { method: 'POST', body })
        setSops((items) => [result.data, ...items])
        setNotice('SOP berhasil ditambahkan.')
      }
      setFormOpen(false)
      setEditing(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteSop(item) {
    if (!window.confirm(`Hapus SOP "${item.title}"?`)) return
    setError('')
    setNotice('')
    try {
      await sopRequest(`/api/sop/${item.id}`, { method: 'DELETE' })
      setSops((items) => items.filter((row) => row.id !== item.id))
      setFormOpen(false)
      setEditing(null)
      setNotice('SOP berhasil dihapus.')
    } catch (err) {
      setError(err.message)
    }
  }

  const shownFrom = filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0
  const shownTo = Math.min(currentPage * PAGE_SIZE, filtered.length)

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-6xl space-y-6 lg:space-y-8">
      <section className="rounded-[28px] border border-slate-300 bg-white p-5 shadow-[0_4px_10px_rgba(28,20,99,0.2)] sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <span className="grad-brand flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-md">
              <Clipboard size={24} />
            </span>
            <div>
              <h1 className="text-xl font-bold leading-tight text-[#1c1463]">
                {manager ? 'Manajemen SOP' : 'Standar Operasional'}
              </h1>
              <p className="mt-1 text-xs text-[#1c1463]">
                {manager
                  ? 'Kelola prosedur operasional untuk karyawan secara terstruktur.'
                  : 'Lihat panduan dan prosedur kerja yang diterbitkan manager.'}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <label className="relative flex-1 md:w-44 md:flex-none">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1) }}
                placeholder={manager ? 'Cari nama SOP...' : 'Cari SOP...'}
                className="w-full rounded-md border border-slate-300 bg-white py-2 pl-8 pr-2 text-xs outline-none placeholder:text-slate-400 focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20"
              />
            </label>
            <label className="relative">
              <select
                value={category === 'all' ? '' : category}
                onChange={(event) => { setCategory(event.target.value || 'all'); setPage(1) }}
                className="appearance-none rounded-md border border-slate-300 bg-white py-2 pl-3 pr-8 text-xs outline-none focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20"
              >
                <option value="">Semua kategori</option>
                {categories.filter((item) => item !== 'Semua').map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600" />
            </label>
          </div>
        </div>

        {manager && (
          <form
            onSubmit={submitForm}
            noValidate
            className="mt-5 rounded-2xl border border-[#d3e2fc] bg-[#e9f0ff] p-4 sm:p-5"
          >
            <h3 className="flex items-center gap-2.5 text-sm font-bold text-[#1c1463]">
              <Plus size={20} />
              {editing ? 'Ubah SOP' : 'Tambahkan SOP Baru'}
            </h3>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_auto] lg:items-end">
              <label className="text-xs font-bold text-[#1c1463]">
                Nama SOP <span className="text-red-500">*</span>
                <input
                  value={form.title}
                  onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))}
                  placeholder="Contoh: Prosedur Pembukaan"
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white py-2.5 px-3 text-sm font-normal outline-none placeholder:text-slate-400 focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20"
                />
              </label>

              <label className="text-xs font-bold text-[#1c1463]">
                Kategori <span className="text-red-500">*</span>
                <select
                  value={form.category}
                  onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))}
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white py-2.5 px-3 text-sm font-normal outline-none focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20"
                >
                  <option>Shift pagi</option>
                  <option>Shift siang</option>
                  <option>Shift malam</option>
                </select>
              </label>

              <label className="text-xs font-bold text-[#1c1463]">
                Tanggal Terbit
                <input
                  type="date"
                  value={form.last_updated || ''}
                  onChange={(event) => setForm((value) => ({ ...value, last_updated: event.target.value }))}
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white py-2.5 px-3 text-sm font-normal outline-none focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20"
                />
              </label>

              <div className="flex items-end gap-2">
                {editing && (
                  <button
                    type="button"
                    onClick={() => { setEditing(null); setForm(EMPTY_FORM); setError('') }}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#1c1463]"
                  >
                    Batal
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="grad-brand fx-chip flex h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  <Bookmark size={15} />
                  {saving ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Simpan'}
                </button>
              </div>

              <label className="text-xs font-bold text-[#1c1463] sm:col-span-2 lg:col-span-4">
                Isi SOP
                <textarea
                  rows={3}
                  value={form.content}
                  onChange={(event) => setForm((value) => ({ ...value, content: event.target.value }))}
                  placeholder="Tuliskan langkah prosedur operasional..."
                  className="mt-1.5 w-full resize-none rounded-md border border-slate-300 bg-white py-2.5 px-3 text-sm font-normal outline-none placeholder:text-slate-400 focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20"
                />
              </label>
            </div>

            {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          </form>
        )}
      </section>

      {notice && <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{notice}</div>}

      <section
        className="rounded-[32px] border border-slate-300 bg-white p-5 shadow-[0_4px_10px_rgba(28,20,99,0.2)] sm:p-6"
        aria-labelledby="daftar-sop"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grad-brand flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-md">
              <List size={24} />
            </span>
            <h2 id="daftar-sop" className="text-xl font-bold text-[#1c1463]">Daftar SOP</h2>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <p className="text-xs text-slate-500">Menampilkan {shownFrom}-{shownTo} dari {filtered.length}</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage <= 1} className="flex h-8 w-8 items-center justify-center rounded-md text-[#1c1463] transition hover:bg-slate-100 disabled:opacity-30"><ChevronLeft size={18} /></button>
              <span className="grad-brand flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-bold text-white">{currentPage}</span>
              <button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage >= pageCount} className="flex h-8 w-8 items-center justify-center rounded-md text-[#1c1463] transition hover:bg-slate-100 disabled:opacity-30"><ChevronRight size={18} /></button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">Memuat data SOP...</div>
        ) : (
          <div className="mt-5" role="table" aria-label="Daftar SOP">
            <div
              role="row"
              className="hidden rounded-sm border border-slate-500/60 bg-[#e9f0ff] px-4 py-3 text-sm font-bold text-[#1c1463] shadow-[0_2px_3px_rgba(0,0,0,0.2)] md:grid md:grid-cols-[3rem_1.4fr_1fr_1.2fr_6rem] md:items-center md:gap-3"
            >
              <span role="columnheader">No</span>
              <span role="columnheader">SOP</span>
              <span role="columnheader">Kategori</span>
              <span role="columnheader">Tanggal Terbit</span>
              <span role="columnheader">Aksi</span>
            </div>

            <div className="space-y-2.5 md:mt-2.5">
              {rows.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
                  Belum ada SOP yang sesuai.
                </p>
              )}

              {rows.map((item, index) => (
                <div
                  key={item.id}
                  role="row"
                  className="rounded-xl border border-slate-300 bg-white p-4 shadow-[0_2px_3px_rgba(0,0,0,0.15)] md:grid md:grid-cols-[3rem_1.4fr_1fr_1.2fr_6rem] md:items-center md:gap-3 md:rounded-sm md:border-slate-500/60 md:px-4 md:py-2.5 md:shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
                >
                  <span role="cell" className="hidden text-sm text-[#1c1463] md:block">
                    {(currentPage - 1) * PAGE_SIZE + index + 1}
                  </span>

                  <div className="flex items-start justify-between gap-3 md:contents">
                    <p role="cell" className="text-sm font-semibold text-[#1c1463] md:font-medium">
                      <span className="mr-2 text-xs text-slate-400 md:hidden">{(currentPage - 1) * PAGE_SIZE + index + 1}. </span>
                      {item.title}
                    </p>
                    <div className="md:hidden">
                      {manager ? (
                        <div className="flex gap-2">
                          <button type="button" onClick={() => openEdit(item)} title="Edit SOP" className="flex h-8 w-8 items-center justify-center rounded-md border border-[#3b3fa8] bg-[#eef1ff] text-[#3b3fa8]"><Pencil size={15} /></button>
                          <button type="button" onClick={() => deleteSop(item)} title="Hapus SOP" className="flex h-8 w-8 items-center justify-center rounded-md border border-red-500 bg-red-50 text-red-600"><Trash2 size={15} /></button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => openEdit(item)} className="rounded-md border border-[#3b32a4] px-3 py-1.5 text-xs font-bold text-[#3b32a4]">Lihat</button>
                      )}
                    </div>
                  </div>

                  <div role="cell" className="mt-3 md:mt-0">
                    <span className="inline-block rounded-full bg-[#cfe1ff] px-3 py-1 text-xs font-semibold text-[#1f5fc2]">{item.category}</span>
                  </div>
                  <p role="cell" className="mt-2 text-sm text-[#1c1463] md:mt-0">
                    {formatDate(item.last_updated)}
                  </p>
                  <div role="cell" className="hidden md:block">
                    {manager ? (
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => openEdit(item)} title="Edit SOP" className="flex h-8 w-8 items-center justify-center rounded-md border border-[#3b3fa8] bg-[#eef1ff] text-[#3b3fa8] transition hover:bg-[#dfe4ff]"><Pencil size={15} /></button>
                        <button type="button" onClick={() => deleteSop(item)} title="Hapus SOP" className="flex h-8 w-8 items-center justify-center rounded-md border border-red-500 bg-red-50 text-red-600 transition hover:bg-red-100"><Trash2 size={15} /></button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => openEdit(item)} className="rounded-md border border-[#3b32a4] px-3 py-1.5 text-xs font-bold text-[#3b32a4]">Lihat</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#100b3d]/55 p-4" onMouseDown={(event) => event.target === event.currentTarget && closeForm()}>
          <motion.div initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#4a86c3]">{editing ? 'DETAIL SOP' : 'SOP BARU'}</p>
                <h2 className="mt-1 text-xl font-bold text-[#1c1463]">{editing ? (manager ? 'Edit SOP' : editing.title) : 'Tambah SOP'}</h2>
              </div>
              <button type="button" onClick={closeForm} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500"><X size={18} /></button>
            </div>

            {manager ? (
              <form onSubmit={submitForm} className="mt-5 grid gap-4">
                <label className="text-xs font-bold text-[#1c1463]">Nama SOP
                  <input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]" />
                </label>
                <label className="text-xs font-bold text-[#1c1463]">Kategori
                  <select value={form.category} onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]">
                    <option>Shift pagi</option>
                    <option>Shift siang</option>
                    <option>Shift malam</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-[#1c1463]">Tanggal Terbit
                  <input type="date" value={form.last_updated || ''} onChange={(event) => setForm((value) => ({ ...value, last_updated: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]" />
                </label>
                <label className="text-xs font-bold text-[#1c1463]">Isi SOP
                  <textarea rows={5} value={form.content} onChange={(event) => setForm((value) => ({ ...value, content: event.target.value }))} className="mt-1.5 w-full resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]" />
                </label>
                {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
                <div className="flex justify-between gap-2">
                  {editing ? (
                    <button type="button" onClick={() => deleteSop(editing)} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600"><Trash2 size={15} /> Hapus</button>
                  ) : <span />}
                  <div className="flex gap-2">
                    <button type="button" onClick={closeForm} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-600">Batal</button>
                    <button type="submit" disabled={saving} className="rounded-xl bg-[#3b32a4] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah SOP'}</button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold text-slate-400">KATEGORI</p><p className="mt-1 text-sm font-bold text-[#25245f]">{editing?.category}</p></div>
                  <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold text-slate-400">TANGGAL TERBIT</p><p className="mt-1 text-sm font-bold text-[#25245f]">{formatDate(editing?.last_updated)}</p></div>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 text-sm leading-7 text-slate-600">{editing?.content || 'Belum ada isi SOP.'}</div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
