import api from './api'

export async function placeOrder(payload) {
  const { data } = await api.post('/orders', payload)
  return data.data
}

export async function getMyOrders(params = {}) {
  const { data } = await api.get('/orders', { params })
  return data.data
}

export async function getAllOrders(params = {}) {
  const { data } = await api.get('/orders/all', { params })
  return data.data
}

export async function getOrder(id) {
  const { data } = await api.get(`/orders/${id}`)
  return data.data
}

export async function updateOrderStatus(id, status) {
  const { data } = await api.patch(`/orders/${id}/status`, { status })
  return data.data
}

export async function cancelOrder(id) {
  const { data } = await api.patch(`/orders/${id}/cancel`)
  return data.data
}
