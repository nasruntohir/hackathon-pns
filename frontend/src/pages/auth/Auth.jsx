// Auth helper BIRONA.
// - Kalau VITE_API_URL diisi (mis. http://localhost:8000), request dikirim ke API Laravel (token / Sanctum personal access token).
// - Kalau kosong, jalan di mode demo (data tersimpan di localStorage browser) supaya login bisa dites tanpa backend.

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const SESSION_KEY = 'birona_session'
const USERS_KEY = 'birona_demo_users'

export const DASHBOARD_PATH = '/dashboard'

export const ROLES = {
  admin: { label: 'Admin', badge: 'Administrator' },
  manager: { label: 'Manager', badge: 'Management' },
  karyawan: { label: 'Karyawan', badge: 'Employee' },
}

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

async function request(path, body) {
  const token = getToken()
  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body ?? {}),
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
    const seed = [
      { id: 1, name: 'Admin Demo', email: 'admin@birona.test', role: 'admin' },
      { id: 2, name: 'Manager Demo', email: 'manager@birona.test', role: 'manager' },
      { id: 3, name: 'Karyawan Demo', email: 'karyawan@birona.test', role: 'karyawan' },
    ]
    users = await Promise.all(
      seed.map(async (u) => ({ ...u, hash: await pwHash(u.email, 'password123') })),
    )
    write(USERS_KEY, users)
  }
  return users
}

/* ---------- API publik ---------- */

export async function login({ identifier, password, role }) {
  let session

  if (API_URL) {
    const data = await request('/api/login', { login: identifier, password, role })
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
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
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
      name,
      email,
      password,
      password_confirmation: confirmPassword,
    })
  }

  const users = await demoUsers()
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('Email sudah terdaftar.')
  }
  const user = {
    id: Date.now(),
    name,
    email,
    role: 'karyawan',
    hash: await pwHash(email, password),
  }
  write(USERS_KEY, [...users, user])
  return { user: { id: user.id, name, email, role: user.role } }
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