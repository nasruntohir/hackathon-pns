import { getToken } from '../auth/birona-auth'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function request(path, { method = 'GET', body } = {}) {
  if (!API_URL) {
    throw new Error('URL backend belum dikonfigurasi. Periksa frontend/.env.')
  }

  const token = getToken()

  if (!token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login kembali.')
  }

  let response

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${token}`,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error('Tidak dapat terhubung ke server BIRONA. Pastikan backend berjalan.')
  }

  const result = await response.json().catch(() => ({}))

  if (!response.ok || result.success === false) {
    const error = new Error(result.message || 'Terjadi kesalahan pada layanan absensi.')
    error.code = result.code || null
    error.details = result.details || null
    throw error
  }

  return result.data
}

export function getAttendanceHistory(month) {
  return request(`/api/attendance/history?month=${encodeURIComponent(month)}`)
}

export async function startAttendance({ action, shiftId }) {
  return request('/api/attendance/start', {
    method: 'POST',
    body: {
      action,
      ...(shiftId ? { shift_id: shiftId } : {}),
    },
  })
}

export async function completeAttendance({
  nonce,
  action,
  shiftId,
  photoBase64,
  location,
  liveness,
  notes,
}) {
  return request('/api/attendance/submit', {
    method: 'POST',
    body: {
      nonce,
      action,
      ...(shiftId ? { shift_id: shiftId } : {}),
      photo_base64: photoBase64,
      location,
      liveness,
      ...(notes !== undefined ? { notes } : {}),
    },
  })
}

export function reviewAttendance({
  workDate,
  employeeId,
  nonce,
  decision,
  notes,
}) {
  return request(
    `/api/attendance/${encodeURIComponent(workDate)}/${encodeURIComponent(employeeId)}/review`,
    {
      method: 'POST',
      body: {
        ...(nonce ? { nonce } : {}),
        decision,
        notes: notes || null,
      },
    },
  )
}
