// Auth + manajemen akun BIRONA.
// - Kalau VITE_API_URL diisi (mis. http://localhost:8000), semua request dikirim ke API Laravel (Bearer token).
// - Kalau kosong, jalan di mode demo (data di localStorage browser) supaya bisa dites tanpa backend.
// PENTING: pengecekan peran di sisi browser hanya untuk UI. Hak akses sebenarnya harus dijaga di Laravel.

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const SESSION_KEY = 'birona_session'
const USERS_KEY = 'birona_demo_users_v2'

// Halaman utama tiap peran setelah login (sesuai rute di AnimatedRoutes)
export function homePathFor(role) {
  if (role === 'manager' || role === 'admin') return '/manager'
  if (role === 'karyawan') return '/employee'
  return '/'
}

export const ROLES = {
  admin: { label: 'Admin', badge: 'Administrator' },
  manager: { label: 'Manager', badge: 'Management' },
  karyawan: { label: 'Karyawan', badge: 'Employee' },
}

// Alias supaya /login/employee (dari halaman pilih peran) dianggap sama dengan karyawan
const ROLE_ALIASES = { employee: 'karyawan', staff: 'karyawan', administrator: 'admin' }

export function resolveRole(key) {
  const k = String(key || '').toLowerCase()
  const resolved = ROLE_ALIASES[k] || k
  return ROLES[resolved] ? resolved : null
}

/* ---------- Akun tetap (mode demo) ----------
   Dibuat sekali saat pertama dipakai. Setelah itu manager bebas menambah / menghapus akun karyawan. */

const FIXED_ACCOUNTS = [
  { id: 1, name: 'Manager BIRONA', email: 'manager@birona.test', password: 'Manager#2026', role: 'manager' },
  { id: 2, name: 'Bagas Pratama', email: 'bagas@birona.test', password: 'Karyawan#101', role: 'karyawan' },
  { id: 3, name: 'Gendis Putri', email: 'gendis@birona.test', password: 'Karyawan#102', role: 'karyawan' },
  { id: 4, name: 'Firmansyah', email: 'firman@birona.test', password: 'Karyawan#103', role: 'karyawan' },
  { id: 5, name: 'Rina Wulandari', email: 'rina@birona.test', password: 'Karyawan#104', role: 'karyawan' },
  { id: 6, name: 'Dimas Aditya', email: 'dimas@birona.test', password: 'Karyawan#105', role: 'karyawan' },
]

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage penuh / diblokir */
  }
}

export function getSession() {
  return read(SESSION_KEY, null)
}

export function getToken() {
  return getSession()?.token ?? null
}

async function request(path, { method = 'POST', body } = {}) {
  const token = getToken()
  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Periksa koneksi anda.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const first = data.errors ? Object.values(data.errors).flat()[0] : null
    throw new Error(first || data.message || 'Terjadi kesalahan. Coba lagi.')
  }
  return data
}

/* ---------- Mode demo ---------- */

async function hash(text) {
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  return btoa(unescape(encodeURIComponent(text)))
}

const pwHash = (email, password) => hash(`${email.toLowerCase()}:${password}`)

async function demoUsers() {
  let users = read(USERS_KEY, null)
  if (!users) {
    users = await Promise.all(
      FIXED_ACCOUNTS.map(async ({ password, ...u }) => ({ ...u, hash: await pwHash(u.email, password) })),
    )
    write(USERS_KEY, users)
  }
  return users
}

const publicUser = ({ hash: _hash, ...u }) => u

/* ---------- Login / register ---------- */

export async function login({ identifier, password, role }) {
  let session

  if (API_URL) {
    const data = await request('/api/login', { body: { login: identifier, password, role } })
    if (!data.token || !data.user) throw new Error('Respons server tidak valid.')
    session = { token: data.token, user: data.user }
  } else {
    const users = await demoUsers()
    const id = identifier.toLowerCase()
    const user = users.find((u) => u.email.toLowerCase() === id || u.name.toLowerCase() === id)
    if (!user || user.hash !== (await pwHash(user.email, password))) {
      throw new Error('Nama/email atau password salah.')
    }
    session = {
      token: `demo-${crypto.randomUUID?.() ?? Date.now()}`,
      user: publicUser(user),
    }
  }

  if (session.user.role && session.user.role !== role) {
    const actual = ROLES[session.user.role]?.label ?? session.user.role
    throw new Error(`Akun ini terdaftar sebagai ${actual}, bukan ${ROLES[role].label}.`)
  }

  write(SESSION_KEY, session)
  return session
}

export async function register({ name, email, password, confirmPassword }) {
  if (API_URL) {
    return request('/api/register', {
      body: { name, email, password, password_confirmation: confirmPassword },
    })
  }
  return createDemoUser({ name, email, password, role: 'karyawan' })
}

export async function logout() {
  if (API_URL && getToken()) {
    try {
      await request('/api/logout')
    } catch {
      /* tetap hapus sesi lokal */
    }
  }
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* abaikan */
  }
}

/* ---------- Kelola akun karyawan (khusus manager) ---------- */

function assertManager() {
  if (getSession()?.user?.role !== 'manager') {
    throw new Error('Hanya manager yang dapat mengelola akun karyawan.')
  }
}

async function createDemoUser({ name, email, password, role }) {
  const users = await demoUsers()
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('Email sudah terdaftar.')
  }
  const user = {
    id: Date.now(),
    name,
    email,
    role,
    hash: await pwHash(email, password),
  }
  write(USERS_KEY, [...users, user])
  return { user: publicUser(user) }
}

// Daftar semua akun karyawan
export async function listEmployees() {
  assertManager()
  if (API_URL) {
    const data = await request('/api/employees', { method: 'GET' })
    return data.data ?? data
  }
  const users = await demoUsers()
  return users.filter((u) => u.role === 'karyawan').map(publicUser)
}

// Tambah akun karyawan baru
export async function addEmployee({ name, email, password }) {
  assertManager()
  const n = String(name || '').trim()
  const e = String(email || '').trim()
  if (!n || !e || !password) throw new Error('Nama, email, dan password wajib diisi.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('Format email tidak valid.')
  if (password.length < 8) throw new Error('Password minimal terdiri dari 8 karakter.')

  if (API_URL) {
    const data = await request('/api/employees', { body: { name: n, email: e, password } })
    return data.user ?? data.data ?? data
  }
  return (await createDemoUser({ name: n, email: e, password, role: 'karyawan' })).user
}

// Hapus akun karyawan (akun manager tidak bisa dihapus lewat fungsi ini)
export async function deleteEmployee(id) {
  assertManager()
  if (API_URL) {
    await request(`/api/employees/${encodeURIComponent(id)}`, { method: 'DELETE' })
    return
  }
  const users = await demoUsers()
  const target = users.find((u) => String(u.id) === String(id))
  if (!target) throw new Error('Akun tidak ditemukan.')
  if (target.role !== 'karyawan') throw new Error('Hanya akun karyawan yang dapat dihapus.')
  write(USERS_KEY, users.filter((u) => u.id !== target.id))
}