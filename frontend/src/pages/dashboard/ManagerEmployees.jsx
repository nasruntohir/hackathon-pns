import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  Check,
  CircleCheck,
  CircleOff,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { getToken } from '../auth/birona-auth'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  position: '',
  phone: '',
}

async function apiRequest(path, options = {}) {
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

export default function ManagerEmployees() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  async function loadEmployees() {
    setLoading(true)
    setError('')
    try {
      const result = await apiRequest('/api/employees', { method: 'GET' })
      setEmployees(Array.isArray(result.data) ? result.data : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEmployees()
  }, [])

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return employees.filter((employee) => {
      const matchesNameOrEmail =
        !keyword ||
        String(employee.name || '').toLowerCase().includes(keyword) ||
        String(employee.email || '').toLowerCase().includes(keyword)

      const active = employee.is_active !== false
      const matchesStatus =
        filter === 'all' ||
        (filter === 'active' && active) ||
        (filter === 'inactive' && !active)

      return matchesNameOrEmail && matchesStatus
    })
  }, [employees, search, filter])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError('')
    setNotice('')
    setFormOpen(true)
  }

  function openEdit(employee) {
    setEditing(employee)
    setForm({
      name: employee.name || '',
      email: employee.email || '',
      password: '',
      position: employee.position || '',
      phone: employee.phone || '',
    })
    setError('')
    setNotice('')
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(null)
    setForm(EMPTY_FORM)
  }

  async function submitAccount(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      if (!form.name.trim() || !form.email.trim()) {
        throw new Error('Nama dan email wajib diisi.')
      }

      const email = form.email.trim().toLowerCase()

      if (!editing && form.password.length < 8) {
        throw new Error('Password minimal 8 karakter.')
      }

      if (editing && form.password && form.password.length < 8) {
        throw new Error('Password baru minimal 8 karakter.')
      }

      if (editing) {
        const result = await apiRequest(`/api/employees/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: form.name.trim(),
            email,
            position: form.position.trim(),
            phone: form.phone.trim(),
            ...(form.password ? { password: form.password } : {}),
          }),
        })
        setEmployees((items) =>
          items.map((item) => (item.id === editing.id ? result.data : item)),
        )
        setNotice('Data karyawan berhasil diperbarui.')
      } else {
        const result = await apiRequest('/api/employees', {
          method: 'POST',
          body: JSON.stringify({
            name: form.name.trim(),
            email,
            password: form.password,
            position: form.position.trim(),
            phone: form.phone.trim(),
          }),
        })
        setEmployees((items) => [result.data, ...items])
        setNotice('Akun karyawan berhasil dibuat dan aktif.')
      }

      closeForm()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus(employee) {
    const nextActive = employee.is_active === false
    setError('')
    setNotice('')

    try {
      const result = await apiRequest(`/api/employees/${employee.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: nextActive }),
      })
      setEmployees((items) =>
        items.map((item) => (item.id === employee.id ? result.data : item)),
      )
      setNotice(nextActive ? 'Akun karyawan berhasil diaktifkan.' : 'Akun karyawan berhasil dinonaktifkan.')
    } catch (err) {
      setError(err.message)
    }
  }

  async function deleteEmployee(employee) {
    const confirmed = window.confirm(
      `Hapus karyawan "${employee.name}"? Akun yang dihapus tidak dapat dikembalikan.`,
    )
    if (!confirmed) return

    setError('')
    setNotice('')
    setDeletingId(employee.id)

    try {
      await apiRequest(`/api/employees/${employee.id}`, { method: 'DELETE' })
      setEmployees((items) => items.filter((item) => item.id !== employee.id))
      setNotice(`Karyawan ${employee.name} berhasil dihapus.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  const activeCount = employees.filter((employee) => employee.is_active !== false).length
  const inactiveCount = employees.length - activeCount

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#4a86c3]">Manajemen Tim</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1c1463] sm:text-3xl">Kelola Akun Karyawan</h1>
          <p className="mt-1 text-sm text-slate-500">Buat akun baru, atur status akses, atau hapus karyawan.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2f209a] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-[#2f209a]/20 transition hover:bg-[#4327c6]"
        >
          <UserPlus size={18} />
          Tambah Karyawan
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          <CircleCheck size={18} /> {notice}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Karyawan</p>
          <p className="mt-2 text-2xl font-bold text-[#1c1463]">{employees.length}</p>
        </div>
        <div className="rounded-2xl border border-green-100 bg-green-50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-green-700">Akun Aktif</p>
          <p className="mt-2 text-2xl font-bold text-green-800">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Akun Nonaktif</p>
          <p className="mt-2 text-2xl font-bold text-slate-700">{inactiveCount}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_16px_rgba(28,20,99,0.08)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau email karyawan..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/15"
            />
          </div>
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#1c1463] outline-none"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Memuat akun karyawan...</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center p-10 text-center text-slate-500">
            <Users size={32} />
            <p className="mt-3 text-sm font-semibold">Belum ada karyawan yang sesuai.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Karyawan</th>
                  <th className="px-5 py-3">Posisi</th>
                  <th className="px-5 py-3">Telepon</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((employee) => {
                  const active = employee.is_active !== false
                  return (
                    <tr key={employee.id} className="text-sm text-slate-700">
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#1c1463]">{employee.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{employee.email}</p>
                      </td>
                      <td className="px-5 py-4">{employee.position || '-'}</td>
                      <td className="px-5 py-4">{employee.phone || '-'}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                          {active ? <CircleCheck size={14} /> : <CircleOff size={14} />}
                          {active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(employee)}
                            title="Edit karyawan"
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#4128c8]/30 text-[#4128c8] hover:bg-[#eef1ff]"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEmployee(employee)}
                            disabled={deletingId === employee.id}
                            title="Hapus karyawan"
                            aria-label={`Hapus ${employee.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStatus(employee)}
                            className={`rounded-lg px-3 py-2 text-xs font-bold ${active ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100' : 'border border-green-200 bg-green-50 text-green-700 hover:bg-green-100'}`}
                          >
                            {active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#100b3d]/55 p-4" onMouseDown={(event) => event.target === event.currentTarget && closeForm()}>
          <motion.div initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#4a86c3]">{editing ? 'EDIT AKUN' : 'AKUN BARU'}</p>
                <h2 className="mt-1 text-xl font-bold text-[#1c1463]">{editing ? 'Perbarui Karyawan' : 'Tambah Karyawan'}</h2>
              </div>
              <button type="button" onClick={closeForm} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={submitAccount} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-[#1c1463] sm:col-span-2">
                Nama Lengkap
                <input value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]" />
              </label>
              <label className="text-xs font-bold text-[#1c1463] sm:col-span-2">
                Email
                <input type="email" value={form.email} onChange={(event) => setForm((value) => ({ ...value, email: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]" />
              </label>
              <label className="text-xs font-bold text-[#1c1463] sm:col-span-2">
                {editing ? 'Password Baru (opsional)' : 'Password'}
                <input type="password" value={form.password} onChange={(event) => setForm((value) => ({ ...value, password: event.target.value }))} placeholder={editing ? 'Kosongkan jika tidak diubah' : 'Minimal 8 karakter'} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]" />
              </label>
              <label className="text-xs font-bold text-[#1c1463]">
                Posisi
                <input value={form.position} onChange={(event) => setForm((value) => ({ ...value, position: event.target.value }))} placeholder="Contoh: Kasir" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]" />
              </label>
              <label className="text-xs font-bold text-[#1c1463]">
                Nomor Telepon
                <input value={form.phone} onChange={(event) => setForm((value) => ({ ...value, phone: event.target.value }))} placeholder="08xxxxxxxxxx" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8]" />
              </label>

              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 sm:col-span-2">{error}</p>}

              <div className="flex justify-end gap-2 sm:col-span-2">
                <button type="button" onClick={closeForm} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-600">Batal</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#2f209a] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                  <Check size={16} /> {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Buat Akun'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}
