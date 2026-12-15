import {
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser'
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

export function getDeviceStatus() {
  return request('/api/auth/device/status')
}

export async function registerDevice({ label } = {}) {
  const optionsData = await request('/api/auth/device/register/options', {
    method: 'POST',
    body: {},
  })

  const response = await startRegistration({
    optionsJSON: optionsData.options,
  })

  return request('/api/auth/device/register/verify', {
    method: 'POST',
    body: {
      challenge_id: optionsData.challenge_id,
      response,
      device_label: label || 'Perangkat utama',
    },
  })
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
  webauthnOptions,
  notes,
}) {
  const webauthnResponse = await startAuthentication({
    optionsJSON: webauthnOptions,
  })

  return request('/api/attendance/submit', {
    method: 'POST',
    body: {
      nonce,
      action,
      ...(shiftId ? { shift_id: shiftId } : {}),
      photo_base64: photoBase64,
      location,
      liveness,
      webauthn_response: webauthnResponse,
      ...(notes !== undefined ? { notes } : {}),
    },
  })
}

export function listDevices(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  return request(`/api/attendance/devices${query}`)
}

export function approveDevice(employeeId) {
  return request(
    `/api/attendance/devices/${encodeURIComponent(employeeId)}/approve`,
    { method: 'POST', body: {} },
  )
}

export function revokeDevice(employeeId) {
  return request(
    `/api/attendance/devices/${encodeURIComponent(employeeId)}/revoke`,
    { method: 'POST', body: {} },
  )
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
