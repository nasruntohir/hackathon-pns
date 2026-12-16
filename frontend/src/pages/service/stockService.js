import { getToken } from '../auth/birona-auth'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function request(path, { method = 'GET', body } = {}) {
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
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error('Tidak dapat terhubung ke server BIRONA. Pastikan backend berjalan.')
  }

  const result = await response.json().catch(() => ({}))

  if (!response.ok || result.success === false) {
    throw new Error(result.message || 'Terjadi kesalahan pada data stok.')
  }

  return result.data
}

// ==========================================
// STOK BAHAN & ITEM
// ==========================================

export function getInventory({ kind, lowStock } = {}) {
  const params = new URLSearchParams()
  if (kind) params.set('kind', kind)
  if (lowStock) params.set('low_stock', '1')
  const query = params.toString()

  return request(`/api/inventory${query ? `?${query}` : ''}`)
}

export function createInventory(payload) {
  return request('/api/inventory', { method: 'POST', body: payload })
}

export function updateInventory(id, payload) {
  return request(`/api/inventory/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function adjustInventory(id, delta, note) {
  return request(`/api/inventory/${encodeURIComponent(id)}/adjust`, {
    method: 'POST',
    body: { delta, note },
  })
}

export function deleteInventory(id) {
  return request(`/api/inventory/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

// ==========================================
// HPP & BIAYA OPERASIONAL
// ==========================================

export function getHpp(allocation = 'equal') {
  return request(`/api/hpp?allocation=${encodeURIComponent(allocation)}`)
}

export function getHppRecipes() {
  return request('/api/hpp/recipes')
}

export function saveHppRecipe(payload) {
  return request('/api/hpp/recipes', { method: 'POST', body: payload })
}

export function deleteHppRecipe(menuId) {
  return request(`/api/hpp/recipes/${encodeURIComponent(menuId)}`, {
    method: 'DELETE',
  })
}

export function getOperationalCosts() {
  return request('/api/hpp/operational-costs')
}

export function createOperationalCost(payload) {
  return request('/api/hpp/operational-costs', {
    method: 'POST',
    body: payload,
  })
}

export function updateOperationalCost(id, payload) {
  return request(`/api/hpp/operational-costs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteOperationalCost(id) {
  return request(`/api/hpp/operational-costs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

// ==========================================
// PREDIKSI ORDER & BELANJA
// ==========================================

export function calculateForecast(payload) {
  return request('/api/forecast', { method: 'POST', body: payload })
}
