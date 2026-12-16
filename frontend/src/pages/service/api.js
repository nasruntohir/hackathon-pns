import axios from 'axios'
import { getToken as getStaffToken } from '../auth/birona-auth'

const RAW_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

// VITE_API_URL diisi tanpa /api (mis. http://localhost:5002),
// sedangkan seluruh endpoint backend diawali /api.
const baseURL = RAW_BASE_URL
  ? `${RAW_BASE_URL}${RAW_BASE_URL.endsWith('/api') ? '' : '/api'}`
  : '/api'

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

// Member menyimpan token di birona_token, sedangkan manager/karyawan
// menyimpannya di sesi birona_session. Prioritaskan token sesuai area
// halaman agar sesi yang satu tidak menimpa yang lain.
function readToken() {
  const memberToken = localStorage.getItem('birona_token')
  const staffToken = getStaffToken()
  const isMemberArea = window.location.pathname.startsWith('/member')

  return isMemberArea
    ? memberToken || staffToken
    : staffToken || memberToken
}

api.interceptors.request.use((config) => {
  const token = readToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('birona_token')
      localStorage.removeItem('birona_member')
    }

    return Promise.reject(error)
  }
)

export function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    'Terjadi kesalahan. Coba lagi.'
  )
}

export default api
