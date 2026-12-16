import api from './api'

export async function getDailyFinance(days = 30) {
  const { data } = await api.get('/finance/daily', { params: { days } })
  return data.data
}
