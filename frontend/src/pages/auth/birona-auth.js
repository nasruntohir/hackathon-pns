
// Auth + manajemen akun BIRONA.
// Backend: Node.js + Express + Firebase.
// Sesi disimpan di localStorage dengan key birona_session.

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

const SESSION_KEY = 'birona_session'

// Normalisasi role backend dan frontend.
export function normalizeRole(role) {
  const key = String(role || '').trim().toLowerCase()

  if (key === 'employee' || key === 'staff') return 'karyawan'
  if (key === 'administrator') return 'admin'

  return key
}

export function homePathFor(role) {
  const normalized = normalizeRole(role)

  if (normalized === 'manager' || normalized === 'admin') return '/manager'
  if (normalized === 'karyawan') return '/employee'

  return '/'
}

export const ROLES = {
  admin: { label: 'Admin', badge: 'Administrator' },
  manager: { label: 'Manager', badge: 'Management' },
  karyawan: { label: 'Karyawan', badge: 'Employee' },
}

export function resolveRole(role) {
  const normalized = normalizeRole(role)
  return ROLES[normalized] ? normalized : null
}

// Penyimpanan sesi.
function read(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Abaikan jika penyimpanan browser tidak tersedia.
  }
}

export function getSession() {
  return read(SESSION_KEY, null)
}

export function getToken() {
  return getSession()?.token ?? null
}

// Request ke backend.
async function request(path, { method = 'POST', body } = {}) {
  if (!API_URL) {
    throw new Error('URL backend belum dikonfigurasi. Periksa frontend/.env.')
  }

  const token = getToken()

  let response

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(
      'Tidak dapat terhubung ke server BIRONA. Pastikan backend berjalan.'
    )
  }

  const result = await response.json().catch(() => ({}))

  if (!response.ok || result.success === false) {
    const error = new Error(
      result.message || 'Terjadi kesalahan. Silakan coba kembali.'
    )

    if (result.code) error.code = result.code
    if (result.details) error.details = result.details

    throw error
  }

  return result
}

function otpChallenge(data) {
  if (!data?.challenge_id) {
    throw new Error('Respons OTP dari server tidak valid.')
  }

  return {
    challengeId: data.challenge_id,
    emailMasked: data.email_masked || '',
    expiresIn: Number(data.expires_in) || 300,
    resendAfter: Number(data.resend_after) || 60,
    devCode: data.dev_code ? String(data.dev_code) : '',
  }
}

function saveSession(data, selectedRole) {
  if (!data?.token || !data?.user) {
    throw new Error('Respons login dari server tidak valid.')
  }

  const session = {
    token: data.token,
    user: {
      ...data.user,
      role: normalizeRole(data.user.role),
    },
  }

  if (selectedRole && session.user.role !== selectedRole) {
    throw new Error('Peran akun tidak sesuai dengan pilihan login.')
  }

  write(SESSION_KEY, session)

  return session
}

// Login tahap 1: validasi email + password, lalu minta OTP dikirim ke email.
export async function login({ identifier, password, role }) {
  const selectedRole = normalizeRole(role)
  const email = String(identifier || '').trim().toLowerCase()

  if (!email || !password) {
    throw new Error('Email dan password wajib diisi.')
  }

  if (!email.includes('@')) {
    throw new Error('Silakan login menggunakan alamat email.')
  }

  let endpoint

  if (selectedRole === 'manager') {
    endpoint = '/api/auth/manager/login'
  } else if (selectedRole === 'karyawan') {
    endpoint = '/api/auth/employee/login'
  } else {
    throw new Error('Jenis akun tidak dikenali.')
  }

  const response = await request(endpoint, {
    method: 'POST',
    body: {
      email,
      password,
    },
  })

  const data = response.data

  if (data?.otp_required) {
    return {
      otpRequired: true,
      ...otpChallenge(data),
      role: selectedRole,
    }
  }

  if (data?.token && data?.user) {
    const session = saveSession(data, selectedRole)
    return { otpRequired: false, session }
  }

  throw new Error('Respons login dari server tidak valid.')
}

// Login tahap 2: verifikasi kode OTP dan simpan sesi.
export async function verifyOtp({ challengeId, code, role }) {
  const response = await request('/api/auth/otp/verify', {
    method: 'POST',
    body: {
      challenge_id: challengeId,
      code,
    },
  })

  return saveSession(response.data, normalizeRole(role))
}

// Kirim ulang kode OTP untuk challenge yang sama.
export async function resendOtp({ challengeId }) {
  const response = await request('/api/auth/otp/resend', {
    method: 'POST',
    body: {
      challenge_id: challengeId,
    },
  })

  return otpChallenge(response.data)
}

// Registrasi akun.
// Endpoint ini dipertahankan sesuai implementasi frontend sebelumnya.
// Perlu disesuaikan jika backend belum menyediakan /api/register.
export async function register({
  name,
  email,
  password,
  confirmPassword,
}) {
  return request('/api/register', {
    body: {
      name,
      email,
      password,
      password_confirmation: confirmPassword,
    },
  })
}

// Logout lokal.
export async function logout() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    // Abaikan jika penyimpanan browser tidak tersedia.
  }
}

// Pastikan hanya Manager yang mengelola akun karyawan.
function assertManager() {
  const session = getSession()

  if (normalizeRole(session?.user?.role) !== 'manager') {
    throw new Error('Hanya Manager yang dapat mengelola akun karyawan.')
  }

  if (!session?.token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login kembali.')
  }
}

// Daftar karyawan.
export async function listEmployees() {
  assertManager()

  const response = await request('/api/employees', {
    method: 'GET',
  })

  return response.data?.employees ?? response.data ?? []
}

// Tambah akun karyawan.
export async function addEmployee({ name, email, password }) {
  assertManager()

  const n = String(name || '').trim()
  const e = String(email || '').trim().toLowerCase()

  if (!n || !e || !password) {
    throw new Error('Nama, email, dan password wajib diisi.')
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
    throw new Error('Format email tidak valid.')
  }

  if (password.length < 8) {
    throw new Error('Password minimal 8 karakter.')
  }

  const response = await request('/api/employees', {
    body: {
      name: n,
      email: e,
      password,
    },
  })

  return response.data?.user ?? response.data
}

// Hapus akun karyawan.
export async function deleteEmployee(id) {
  assertManager()

  if (!id) {
    throw new Error('ID karyawan tidak ditemukan.')
  }

  await request(`/api/employees/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
