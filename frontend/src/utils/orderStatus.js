import {
  CheckCircle2,
  Clock3,
  Truck,
  XCircle,
} from 'lucide-react'

// Status pesanan dari backend dipakai bersama oleh halaman member,
// lacak pesanan, dan konfirmasi pesanan karyawan/manager.
export const ORDER_STATUS = {
  pending: {
    label: 'Menunggu Konfirmasi',
    short: 'Menunggu',
    className: 'bg-amber-50 text-amber-700',
    icon: Clock3,
  },
  confirmed: {
    label: 'Dikonfirmasi',
    short: 'Dikonfirmasi',
    className: 'bg-sky-50 text-sky-700',
    icon: CheckCircle2,
  },
  preparing: {
    label: 'Sedang Diproses',
    short: 'Diproses',
    className: 'bg-blue-50 text-blue-700',
    icon: Clock3,
  },
  ready: {
    label: 'Siap Diambil',
    short: 'Siap',
    className: 'bg-indigo-50 text-indigo-700',
    icon: Truck,
  },
  completed: {
    label: 'Selesai',
    short: 'Selesai',
    className: 'bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Dibatalkan',
    short: 'Dibatalkan',
    className: 'bg-red-50 text-red-600',
    icon: XCircle,
  },
}

export function statusMeta(status) {
  return ORDER_STATUS[status] || ORDER_STATUS.pending
}

export function formatOrderDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatOrderTime(value) {
  if (!value) return '-'
  return `${new Date(value).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })} WIB`
}
