import api from './api'

export async function registerMember(payload) {
  const { data } = await api.post('/auth/member/register', payload)
  const result = data?.data || {}

  if (!result.token || !result.member) {
    throw new Error('Respons registrasi Member dari server tidak valid.')
  }

  return { token: result.token, member: result.member }
}

export async function loginMember(payload) {
  const { data } = await api.post('/auth/member/login', payload)
  const result = data?.data || {}

  if (!result.token || !result.member) {
    throw new Error('Respons login Member dari server tidak valid.')
  }

  return { token: result.token, member: result.member }
}

export async function getMe() {
  const { data } = await api.get('/member/me')
  return data.data
}

export async function updateProfile(payload) {
  const { data } = await api.patch('/member/profile', payload)
  return data.data
}

export async function changePassword(payload) {
  const { data } = await api.post('/member/profile/password', payload)
  return data.data
}

export async function getPointHistory(params = {}) {
  const { data } = await api.get('/member/points/history', { params })
  return data.data
}

export async function getVoucherCatalog() {
  const { data } = await api.get('/member/vouchers/catalog')
  return data.data
}

export async function redeemVoucher(voucherId) {
  const { data } = await api.post('/member/vouchers/redeem', {
    voucher_id: voucherId,
  })
  return data.data
}

export async function getMyVouchers() {
  const { data } = await api.get('/member/vouchers')
  return data.data
}

export function saveSession({ token, member }) {
  localStorage.setItem('birona_token', token)
  localStorage.setItem('birona_member', JSON.stringify(member))
  window.dispatchEvent(new Event('birona_member_updated'))
}

export function updateCachedMember(member) {
  localStorage.setItem('birona_member', JSON.stringify(member))
  window.dispatchEvent(new Event('birona_member_updated'))
}

export function clearSession() {
  localStorage.removeItem('birona_token')
  localStorage.removeItem('birona_member')
}

export function getCachedMember() {
  try {
    return JSON.parse(localStorage.getItem('birona_member') || 'null')
  } catch {
    return null
  }
}

export function hasSession() {
  return Boolean(localStorage.getItem('birona_token'))
}
