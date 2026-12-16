import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  Banknote,
  Download,
  FileText,
  ReceiptText,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'

import { getDailyFinance } from '../service/financeService'
import {
  exportRowsToExcel,
  formatNumber,
  formatRupiah,
} from '../../utils/exportExcel'
import { exportReportToPdf } from '../../utils/exportPdf'

const cardCls =
  'rounded-[22px] border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(28,20,99,0.07)]'

const RANGES = [
  { days: 7, label: '7 Hari' },
  { days: 30, label: '30 Hari' },
  { days: 90, label: '90 Hari' },
]

function formatDate(value) {
  if (!value) return '-'
  return new Date(`${value}T00:00:00+07:00`).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTime(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const EXCEL_COLUMNS = [
  { label: 'Tanggal', key: 'date', width: 14 },
  { label: 'Jumlah Pesanan', key: 'orders', width: 14 },
  { label: 'Pemasukan', key: 'income', width: 16 },
  { label: 'Pengeluaran', key: 'expense', width: 16 },
  { label: 'Laba Bersih', key: 'net', width: 16 },
]

const PDF_COLUMNS = [
  { label: 'Tanggal', value: (row) => formatDate(row.date) },
  { label: 'Pesanan', value: (row) => formatNumber(row.orders) },
  { label: 'Pemasukan', value: (row) => formatRupiah(row.income) },
  { label: 'Pengeluaran', value: (row) => formatRupiah(row.expense) },
  { label: 'Laba Bersih', value: (row) => formatRupiah(row.net) },
]

export default function ManagerFinance() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const timerRef = useRef(null)

  async function load({ silent = false } = {}) {
    if (!silent) setLoading(true)
    setError('')

    try {
      const result = await getDailyFinance(days)
      setData(result)
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    load()

    // Data terus diperbarui (pesanan baru & pembelian stok).
    timerRef.current = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        load({ silent: true })
      }
    }, 15000)

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days])

  const rows = data?.rows || []
  const totals = data?.totals || {
    income: 0,
    expense: 0,
    net: 0,
    orders: 0,
  }

  const stats = [
    {
      label: 'Pemasukan',
      value: formatRupiah(totals.income),
      suffix: `${formatNumber(totals.orders)} pesanan`,
      icon: TrendingUp,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Pengeluaran Stok',
      value: formatRupiah(totals.expense),
      suffix: 'pembelian bahan baku',
      icon: TrendingDown,
      tone: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'Laba Bersih',
      value: formatRupiah(totals.net),
      suffix: 'pemasukan − pengeluaran',
      icon: Wallet,
      tone:
        totals.net >= 0
          ? 'bg-[#eef1ff] text-[#3d32a5]'
          : 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Total Pesanan',
      value: formatNumber(totals.orders),
      suffix: `dalam ${data?.days || days} hari`,
      icon: ReceiptText,
      tone: 'bg-blue-50 text-blue-700',
    },
  ]

  function handleExportExcel() {
    if (!rows.length) return

    exportRowsToExcel(rows, {
      sheetName: 'Keuangan Harian',
      fileName: `keuangan-harian-${new Date().toISOString().slice(0, 10)}`,
      columns: EXCEL_COLUMNS,
    })
  }

  function handleExportPdf() {
    if (!rows.length) return

    exportReportToPdf({
      title: 'Laporan Keuangan Harian BIRONA',
      subtitle: `Periode ${days} hari terakhir · pemasukan pesanan dan pengeluaran pembelian stok`,
      columns: PDF_COLUMNS,
      rows,
      footer: `Total: Pemasukan ${formatRupiah(
        totals.income
      )} · Pengeluaran ${formatRupiah(
        totals.expense
      )} · Laba Bersih ${formatRupiah(totals.net)}`,
    })
  }

  return (
    <div className="space-y-5">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${cardCls} overflow-hidden`}
      >
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border-4 border-[#eef1ff] bg-[#e7eaff] text-[#3d32a5]">
              <Banknote size={23} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7774a8]">
                Laporan Keuangan
              </p>
              <h1 className="mt-1 text-xl font-bold text-[#1d1d47]">
                Pemasukan Harian
              </h1>
              <p className="mt-1 max-w-2xl text-xs text-slate-500">
                Pemasukan dari pesanan dan pengeluaran pembelian stok bahan
                baku, diperbarui otomatis setiap 15 detik.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => load()}
              disabled={loading}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>
      </motion.section>

      <div className="flex flex-wrap items-center gap-2">
        {RANGES.map((range) => (
          <button
            key={range.days}
            type="button"
            onClick={() => setDays(range.days)}
            className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              days === range.days
                ? 'bg-[#3d32a5] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {range.label}
          </button>
        ))}
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon

          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`${cardCls} p-5`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold text-slate-500">
                  {stat.label}
                </p>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tone}`}
                >
                  <Icon size={18} />
                </span>
              </div>
              <p className="mt-3 break-words text-xl font-extrabold text-[#1d1d47]">
                {stat.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">{stat.suffix}</p>
            </motion.div>
          )
        })}
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}

      <section className={`${cardCls} overflow-hidden`}>
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-sm font-bold text-[#25245f]">
              Rincian Harian
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              {rows.length} hari memiliki aktivitas
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={!rows.length}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dcd9fa] bg-[#f5f4ff] px-4 text-xs font-bold text-[#40369d] transition hover:bg-[#eae8ff] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={15} />
              Excel
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={!rows.length}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dcd9fa] bg-[#f5f4ff] px-4 text-xs font-bold text-[#40369d] transition hover:bg-[#eae8ff] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileText size={15} />
              PDF
            </button>
          </div>
        </div>

        {loading ? (
          <div className="px-5 py-14 text-center text-xs text-slate-400">
            Memuat laporan keuangan...
          </div>
        ) : rows.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Wallet size={25} />
            </div>
            <h3 className="mt-4 text-sm font-bold text-[#1d1d47]">
              Belum ada data keuangan
            </h3>
            <p className="mt-2 text-xs text-slate-400">
              Data muncul setelah ada pesanan atau pembelian stok.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3">Tanggal</th>
                  <th className="px-3 py-3 text-right">Pesanan</th>
                  <th className="px-3 py-3 text-right">Pemasukan</th>
                  <th className="px-3 py-3 text-right">Pengeluaran</th>
                  <th className="px-5 py-3 text-right">Laba Bersih</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.date}
                    className="border-b border-slate-50 text-xs text-slate-600 last:border-0 hover:bg-slate-50/60"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#25245f]">
                      {formatDate(row.date)}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      {formatNumber(row.orders)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-semibold text-emerald-600">
                      {formatRupiah(row.income)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-semibold text-rose-500">
                      {formatRupiah(row.expense)}
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-bold ${
                        row.net >= 0 ? 'text-[#25245f]' : 'text-amber-600'
                      }`}
                    >
                      {formatRupiah(row.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`${cardCls} overflow-hidden`}>
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="text-sm font-bold text-[#25245f]">
            Pengeluaran Stok Terbaru
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Pembelian bahan baku dari halaman Input Stok.
          </p>
        </div>

        {(data?.recent_expenses || []).length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-slate-400 sm:px-6">
            Belum ada pengeluaran stok tercatat.
          </p>
        ) : (
          <div className="divide-y divide-slate-50">
            {data.recent_expenses.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#25245f]">
                    {entry.description}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {formatDateTime(entry.created_at)} · {entry.category}
                  </p>
                </div>
                <p className="shrink-0 text-xs font-bold text-rose-500">
                  −{formatRupiah(entry.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
