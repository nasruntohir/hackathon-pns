import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('birona_token')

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
