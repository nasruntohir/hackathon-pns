import api from './api'

export async function getMenus(params = {}) {
  const { data } = await api.get('/menus', { params })
  return data.data
}

export async function createMenu(payload) {
  const { data } = await api.post('/menus', payload)
  return data.data
}

export async function updateMenu(id, payload) {
  const { data } = await api.patch(`/menus/${id}`, payload)
  return data.data
}

export async function deleteMenu(id) {
  const { data } = await api.delete(`/menus/${id}`)
  return data.data
}
