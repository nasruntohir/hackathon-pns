import { useEffect, useId, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Bookmark,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  Pencil,
  Search,
  Trash,
  TriangleExclamationPoint,
  X,
} from 'lucide-react'
import { getToken } from '../auth/birona-auth'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

const STORAGE_KEY = 'birona_shifts'
const PAGE_SIZE = 5

const DEFAULT_SHIFTS = [
  { id: 1, name: 'Shift pagi', start: '08.00', end: '13.00', days: { weekday: true, sat: false, sun: false }, active: true },
  { id: 2, name: 'Shift siang', start: '13.00', end: '18.00', days: { weekday: true, sat: false, sun: false }, active: true },
  { id: 3, name: 'Shift malam', start: '18.00', end: '23.00', days: { weekday: true, sat: false, sun: false }, active: true },
]

const EMPTY_FORM = { name: '', start: '', end: '', days: { weekday: true, sat: false, sun: false } }

/* ---------- Helper ---------- */

function loadShifts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const data = raw ? JSON.parse(raw) : null
    return Array.isArray(data) ? data : DEFAULT_SHIFTS
  } catch {
    return DEFAULT_SHIFTS
  }
}

function normTime(value) {
  const m = String(value).trim().match(/^(\d{1,2})[.:](\d{2})$/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}.${m[2]}`
}

function dayLabel({ weekday, sat, sun }) {
  if (weekday && sat && sun) return 'Setiap hari'
  if (weekday && sat) return 'Sen - Sab'
  if (weekday && sun) return 'Sen - Jum, Min'
  if (weekday) return 'Sen - Jum'
  if (sat && sun) return 'Sab - Min'
  if (sat) return 'Sab'
  if (sun) return 'Min'
  return '-'
}

const inputCls =
  'w-full rounded-md border border-slate-300 bg-white py-2.5 pl-3 pr-9 text-sm text-[#1c1463] outline-none transition placeholder:text-slate-400 focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20'

/* ---------- Komponen kecil ---------- */

function Field({ label, children }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-[#1c1463]">
        {label} <span className="text-red-500">*</span>
      </label>
      {children(id)}
    </div>
  )
}

function StatusPill({ active, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      title="Klik untuk ubah status"
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4128c8] ${
        active ? 'bg-[#c4f7b5] text-[#0b5a0b]' : 'bg-slate-200 text-slate-600'
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${active ? 'bg-green-600' : 'bg-slate-400'}`} />
      {active ? 'Aktif' : 'Nonaktif'}
    </button>
  )
}

function DayPill({ children }) {
  return (
    <span className="inline-block rounded-full bg-[#cfe1ff] px-3 py-1 text-xs font-semibold text-[#1f5fc2]">
      {children}
    </span>
  )
}

function Actions({ onEdit, onDelete, name }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Ubah ${name}`}
        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#3b3fa8] bg-[#eef1ff] text-[#3b3fa8] transition hover:bg-[#dfe4ff]"
      >
        <Pencil size={15} />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Hapus ${name}`}
        className="flex h-8 w-8 items-center justify-center rounded-md border border-red-500 bg-red-50 text-red-600 transition hover:bg-red-100"
      >
        <Trash size={15} />
      </button>
    </div>
  )
}

const cardCls =
  'rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_4px_10px_rgba(28,20,99,0.2)] sm:p-6'

const GRID = 'md:grid md:grid-cols-[3rem_1.3fr_1.2fr_1fr_1fr_6rem] md:items-center md:gap-3'

/* ---------- Halaman ---------- */

export default function ManagerShift() {
  const [shifts, setShifts] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [toDelete, setToDelete] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(shifts))
    } catch {
      /* abaikan */
    }
  }, [shifts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return shifts.filter(
      (s) =>
        (!q || s.name.toLowerCase().includes(q)) &&
        (statusFilter === 'all' || (statusFilter === 'active') === s.active),
    )
  }, [shifts, query, statusFilter])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const from = (current - 1) * PAGE_SIZE
  const rows = filtered.slice(from, from + PAGE_SIZE)

  useEffect(() => {
    if (page !== current) setPage(current)
  }, [page, current])

  useEffect(() => {
    if (!toDelete) return
    const onKey = (e) => e.key === 'Escape' && setToDelete(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [toDelete])

  const setDay = (key) =>
    setForm((f) => ({ ...f, days: { ...f.days, [key]: !f.days[key] } }))

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const name = form.name.trim()
    const start = normTime(form.start)
    const end = normTime(form.end)

    if (!name) return setError('Nama shift wajib diisi.')
    if (!start || !end) return setError('Isi waktu dengan format jam, contoh 08.00.')
    if (start === end) return setError('Waktu mulai dan selesai tidak boleh sama.')
    if (!form.days.weekday && !form.days.sat && !form.days.sun) {
      return setError('Pilih minimal satu hari kerja.')
    }
    if (shifts.some((s) => s.id !== editingId && s.name.toLowerCase() === name.toLowerCase())) {
      return setError('Nama shift sudah dipakai.')
    }

    try {
      const token = getToken()
      const body = JSON.stringify({
        name,
        start_time: start.replace('.', ':'),
        end_time: end.replace('.', ':'),
        days: form.days,
      })

      const response = await fetch(
        `${API_URL}${editingId ? `/api/shifts/templates/${editingId}` : '/api/shifts/templates'}`,
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body,
        },
      )
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Gagal menyimpan shift.')

      const item = result.data
      const mapped = {
        id: item.id,
        name: item.name,
        start: String(item.start_time || '').replace(':', '.'),
        end: String(item.end_time || '').replace(':', '.'),
        days: item.days || form.days,
        active: item.is_active !== false,
      }

      setShifts((list) => editingId
        ? list.map((shift) => (shift.id === editingId ? mapped : shift))
        : [mapped, ...list]
      )
      setQuery('')
      setStatusFilter('all')
      if (!editingId) setPage(Math.ceil((shifts.length + 1) / PAGE_SIZE))
      resetForm()
    } catch (err) {
      setError(err.message)
    }
  }

  function startEdit(shift) {
    setEditingId(shift.id)
    setForm({ name: shift.name, start: shift.start, end: shift.end, days: { ...shift.days } })
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function confirmDelete() {
    try {
      const token = getToken()
      const response = await fetch(`${API_URL}/api/shifts/templates/${toDelete.id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Gagal menghapus shift.')
      setShifts((list) => list.filter((s) => s.id !== toDelete.id))
      if (editingId === toDelete.id) resetForm()
      setToDelete(null)
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleActive = async (id) => {
    const shift = shifts.find((item) => item.id === id)
    if (!shift) return

    try {
      const token = getToken()
      const response = await fetch(`${API_URL}/api/shifts/templates/${id}`, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: !shift.active }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Gagal mengubah status shift.')
      setShifts((list) => list.map((s) => (s.id === id ? { ...s, active: !s.active } : s)))
    } catch (err) {
      setError(err.message)
    }
  }
  const shownFrom = filtered.length ? from + 1 : 0
  const shownTo = from + rows.length

  useEffect(() => {
    async function loadTemplates() {
      const token = getToken()
      if (!API_URL || !token) return

      try {
        const response = await fetch(`${API_URL}/api/shifts/templates`, {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.message || 'Gagal memuat shift.')

        setShifts((result.data || []).map((item) => ({
          id: item.id,
          name: item.name,
          start: String(item.start_time || '').replace(':', '.'),
          end: String(item.end_time || '').replace(':', '.'),
          days: item.days || { weekday: true, sat: false, sun: false },
          active: item.is_active !== false,
        })))
      } catch (err) {
        setError(err.message)
      }
    }

    loadTemplates()
  }, [])

  return (
    <div className="mx-auto max-w-6xl space-y-6 lg:space-y-8">
      {/* Form */}
      <section className={cardCls} aria-labelledby="atur-shift">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <span className="grad-brand flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-md">
              <CalendarDays size={24} />
            </span>
            <div>
              <h2 id="atur-shift" className="text-xl font-bold leading-tight text-[#1c1463]">
                Atur Shift
              </h2>
              <p className="text-xs text-[#1c1463]">
                Kelola jadwal kerja karyawan dengan mudah dan terstruktur.
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <label className="relative flex-1 md:w-44 md:flex-none">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
                placeholder="Cari nama shift..."
                aria-label="Cari nama shift"
                className="w-full rounded-md border border-slate-300 bg-white py-2 pl-8 pr-2 text-xs outline-none placeholder:text-slate-400 focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20"
              />
            </label>
            <label className="relative">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter status shift"
                className="appearance-none rounded-md border border-slate-300 bg-white py-2 pl-3 pr-8 text-xs outline-none focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/20"
              >
                <option value="all">Semua shift</option>
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600" />
            </label>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 rounded-2xl border border-[#d3e2fc] bg-[#e9f0ff] p-4 sm:p-5"
        >
          <h3 className="flex items-center gap-2.5 text-sm font-bold text-[#1c1463]">
            <CalendarPlus size={20} />
            {editingId ? 'Ubah Shift' : 'Tambahkan Shift Baru'}
          </h3>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.5fr_auto] lg:items-end">
            <Field label="Nama Shift">
              {(id) => (
                <div className="relative">
                  <input
                    id={id}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Shift Pagi"
                    maxLength={40}
                    className={inputCls}
                  />
                  <Clock size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1c1463]" />
                </div>
              )}
            </Field>

            <Field label="Waktu Mulai">
              {(id) => (
                <div className="relative">
                  <input
                    id={id}
                    value={form.start}
                    onChange={(e) => setForm({ ...form, start: e.target.value })}
                    placeholder="08.00"
                    inputMode="numeric"
                    maxLength={5}
                    className={inputCls}
                  />
                  <Clock size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1c1463]" />
                </div>
              )}
            </Field>

            <Field label="Waktu Selesai">
              {(id) => (
                <div className="relative">
                  <input
                    id={id}
                    value={form.end}
                    onChange={(e) => setForm({ ...form, end: e.target.value })}
                    placeholder="16.00"
                    inputMode="numeric"
                    maxLength={5}
                    className={inputCls}
                  />
                  <Clock size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1c1463]" />
                </div>
              )}
            </Field>

            <div className="sm:col-span-2 lg:col-span-1">
              <span className="mb-1.5 block text-xs font-bold text-[#1c1463]">
                Hari Kerja <span className="text-red-500">*</span>
              </span>
              <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-300 bg-white p-1.5" role="group" aria-label="Hari kerja">
                {[
                  { key: 'weekday', label: 'Sen - Jum' },
                  { key: 'sat', label: 'Sab' },
                  { key: 'sun', label: 'Min' },
                ].map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDay(key)}
                    aria-pressed={form.days[key]}
                    className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4128c8] ${
                      form.days[key]
                        ? 'bg-[#1c1463] text-white shadow'
                        : 'border border-slate-300 bg-white text-[#1c1463] hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#1c1463] transition hover:bg-slate-50"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                className="grad-brand fx-chip flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-6 py-2.5 text-xs font-semibold text-white transition hover:brightness-110 active:scale-[0.98] lg:flex-none"
              >
                <Bookmark size={15} />
                {editingId ? 'Simpan perubahan' : 'Simpan'}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
        </form>
      </section>

      {/* Daftar */}
      <section
        className="rounded-[32px] border border-slate-300 bg-white p-5 shadow-[0_4px_10px_rgba(28,20,99,0.2)] sm:p-6"
        aria-labelledby="daftar-shift"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grad-brand flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-md">
              <List size={24} />
            </span>
            <h2 id="daftar-shift" className="text-xl font-bold text-[#1c1463]">
              Daftar Shift
            </h2>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <p className="text-xs text-slate-500">
              Menampilkan {shownFrom}-{shownTo} dari {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(current - 1)}
                disabled={current <= 1}
                aria-label="Halaman sebelumnya"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#1c1463] transition hover:bg-slate-100 disabled:opacity-30"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="grad-brand flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-bold text-white">
                {current}
              </span>
              <button
                type="button"
                onClick={() => setPage(current + 1)}
                disabled={current >= pageCount}
                aria-label="Halaman berikutnya"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#1c1463] transition hover:bg-slate-100 disabled:opacity-30"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5" role="table" aria-label="Daftar shift">
          {/* Header kolom (tablet ke atas) */}
          <div
            role="row"
            className={`hidden rounded-sm border border-slate-500/60 bg-[#e9f0ff] px-4 py-3 text-sm font-bold text-[#1c1463] shadow-[0_2px_3px_rgba(0,0,0,0.2)] ${GRID}`}
          >
            <span role="columnheader">No</span>
            <span role="columnheader">Nama shift</span>
            <span role="columnheader">Waktu</span>
            <span role="columnheader">Hari Kerja</span>
            <span role="columnheader">Status</span>
            <span role="columnheader">Aksi</span>
          </div>

          <div className="space-y-2.5 md:mt-2.5">
            {rows.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
                {shifts.length === 0 ? 'Belum ada shift. Tambahkan shift pertama di atas.' : 'Tidak ada shift yang cocok.'}
              </p>
            )}

            {rows.map((s, i) => (
              <div
                key={s.id}
                role="row"
                className={`rounded-xl border border-slate-300 bg-white p-4 shadow-[0_2px_3px_rgba(0,0,0,0.15)] md:rounded-sm md:border-slate-500/60 md:px-4 md:py-2.5 md:shadow-[0_2px_3px_rgba(0,0,0,0.25)] ${GRID} ${
                  s.active ? '' : 'opacity-75'
                }`}
              >
                <span role="cell" className="hidden text-sm text-[#1c1463] md:block">
                  {from + i + 1}
                </span>

                <div className="flex items-start justify-between gap-3 md:contents">
                  <div className="md:contents">
                    <p role="cell" className="text-sm font-semibold text-[#1c1463] md:font-medium">
                      {s.name}
                    </p>
                    <p role="cell" className="mt-0.5 text-sm text-[#1c1463] md:mt-0">
                      {s.start} - {s.end}
                    </p>
                  </div>
                  <div className="md:hidden">
                    <Actions name={s.name} onEdit={() => startEdit(s)} onDelete={() => setToDelete(s)} />
                  </div>
                </div>

                <div role="cell" className="mt-3 md:mt-0">
                  <DayPill>{dayLabel(s.days)}</DayPill>
                </div>
                <div role="cell" className="mt-2 md:mt-0">
                  <StatusPill active={s.active} onToggle={() => toggleActive(s.id)} />
                </div>
                <div role="cell" className="hidden md:block">
                  <Actions name={s.name} onEdit={() => startEdit(s)} onDelete={() => setToDelete(s)} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dialog hapus */}
      <AnimatePresence>
        {toDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0e0a3a]/60 px-4"
            onClick={() => setToDelete(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="hapus-judul"
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <TriangleExclamationPoint size={22} />
                </span>
                <button
                  type="button"
                  onClick={() => setToDelete(null)}
                  aria-label="Tutup"
                  className="rounded-md p-1 text-slate-400 transition hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
              <h3 id="hapus-judul" className="mt-4 text-lg font-bold text-[#1c1463]">
                Hapus shift ini?
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Shift <strong>{toDelete.name}</strong> ({toDelete.start} - {toDelete.end}) akan dihapus
                dan tidak dapat dikembalikan.
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setToDelete(null)}
                  className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-[#1c1463] transition hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                  Hapus
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}