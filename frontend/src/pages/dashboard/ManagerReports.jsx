import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from 'lucide-react'

import {
  exportRowsToExcel,
  formatNumber,
  formatRupiah,
} from '../../utils/exportExcel'
import { calculateForecast } from '../service/stockService'
import { getMenus } from '../service/menuService'
import { getAllOrders } from '../service/orderService'

const cardCls =
  'rounded-[22px] border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(28,20,99,0.07)]'

const PERIOD_OPTIONS = [7, 14, 30]
const HISTORY_OPTIONS = [7, 14, 30, 60, 90]

export default function ManagerReports() {
  const [forecastDays, setForecastDays] = useState(7)
  const [historyDays, setHistoryDays] = useState(30)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')

    try {
      const orders = await getAllOrders()
      const menus = await getMenus()
      const products = menus.map((menu) => ({
        id: menu.id,
        name: menu.name,
        price: Number(menu.price) || 0,
        category: menu.category || null,
      }))
      const payload = {
        days: forecastDays,
        history_days: historyDays,
        products,
        ...(orders.length ? { orders } : {}),
      }

      const data = await calculateForecast(payload)
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forecastDays, historyDays])

  const stats = useMemo(
    () => [
      {
        label: 'Prediksi Item Terjual',
        value: formatNumber(result?.totals?.predicted_units || 0),
        icon: TrendingUp,
        tone: 'bg-[#eef1ff] text-[#3d32a5]',
      },
      {
        label: 'Prediksi Omzet',
        value: formatRupiah(result?.totals?.predicted_revenue),
        icon: Wallet,
        tone: 'bg-indigo-50 text-indigo-600',
      },
      {
        label: 'Perkiraan Belanja',
        value: formatRupiah(result?.totals?.shopping_cost),
        icon: ShoppingCart,
        tone: 'bg-amber-50 text-amber-700',
      },
      {
        label: 'Bahan Perlu Dibeli',
        value: formatNumber(result?.totals?.shopping_items || 0),
        icon: Calculator,
        tone: 'bg-emerald-50 text-emerald-700',
      },
    ],
    [result],
  )

  function handleExport() {
    if (!result) return

    exportRowsToExcel(result.items || [], {
      sheetName: 'Prediksi Order',
      fileName: `prediksi-order-${forecastDays}hari`,
      columns: [
        { label: 'Item', key: 'name', width: 28 },
        { label: 'Terjual (histori)', key: 'sold_qty', width: 16 },
        { label: 'Rata-rata / hari', key: 'avg_per_day', width: 16 },
        { label: 'Prediksi Order', key: 'predicted_qty', width: 16 },
        { label: 'Harga', key: 'price', width: 14 },
        { label: 'Prediksi Omzet', key: 'predicted_revenue', width: 18 },
      ],
    })
  }

  function handleExportShopping() {
    if (!result?.shopping?.length) return

    exportRowsToExcel(result.shopping, {
      sheetName: 'Belanja Bahan',
      fileName: `belanja-bahan-${forecastDays}hari`,
      columns: [
        { label: 'Bahan', key: 'name', width: 26 },
        { label: 'Satuan', key: 'unit', width: 10 },
        { label: 'Stok Saat Ini', key: 'stock', width: 14 },
        { label: 'Kebutuhan', key: 'required', width: 14 },
        { label: 'Perlu Dibeli', key: 'buy_qty', width: 14 },
        { label: 'Harga Satuan', key: 'unit_cost', width: 14 },
        { label: 'Subtotal', key: 'subtotal', width: 16 },
      ],
    })
  }

  return (
    <div className="space-y-5">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${cardCls} overflow-hidden`}
      >
        <div className="flex flex-col gap-4 px-5 py-5 xl:flex-row xl:items-center xl:justify-between sm:px-7">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border-4 border-[#eef1ff] bg-[#e7eaff] text-[#3d32a5]">
              <TrendingUp size={23} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7774a8]">
                Laporan & Prediksi
              </p>
              <h1 className="mt-1 text-xl font-bold text-[#1d1d47]">
                Prediksi Order & Perhitungan Belanja
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Prediksi diambil dari rata-rata penjualan item, lalu dihitung kebutuhan bahan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] font-semibold text-slate-500">
              Histori
            </label>
            <select
              value={historyDays}
              onChange={(event) => setHistoryDays(Number(event.target.value))}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600"
            >
              {HISTORY_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} hari
                </option>
              ))}
            </select>
            <label className="text-[11px] font-semibold text-slate-500">
              Prediksi
            </label>
            <select
              value={forecastDays}
              onChange={(event) => setForecastDays(Number(event.target.value))}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600"
            >
              {PERIOD_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} hari
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={load}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500"
              aria-label="Muat ulang prediksi"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={!result?.items?.length}
              className="flex h-10 items-center gap-2 rounded-xl border border-[#dcd9fa] bg-[#f5f4ff] px-4 text-xs font-bold text-[#40369d] disabled:opacity-50"
            >
              <Download size={15} />
              Export Prediksi
            </button>
          </div>
        </div>
      </motion.section>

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
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tone}`}>
                  <Icon size={18} />
                </span>
              </div>
              <p className="mt-3 text-xl font-extrabold text-[#1d1d47]">
                {loading ? '...' : stat.value}
              </p>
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

      <div className="rounded-xl border border-[#e5e2ff] bg-[#f7f6ff] px-4 py-3 text-[11px] text-slate-600">
        <span className="font-bold text-[#3d32a5]">Cara hitung: </span>
        prediksi qty = rata-rata penjualan per hari × {forecastDays} hari. Kebutuhan bahan =
        prediksi qty item × kebutuhan bahan pada resep HPP. Belanja = kebutuhan − stok saat ini.
        {result?.period && (
          <span className="ml-1 text-slate-400">
            ({result.period.order_count} pesanan dalam {result.period.history_days} hari terakhir)
          </span>
        )}
      </div>

      {result?.unmapped_items?.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-700">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Sebagian item belum punya resep HPP.</p>
            <p className="mt-1">
              {result.unmapped_items.map((item) => item.name).join(', ')} — tambahkan resepnya di
              halaman HPP agar kebutuhan bahan ikut dihitung.
            </p>
          </div>
        </div>
      )}

      <section className={`${cardCls} overflow-hidden`}>
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-sm font-bold text-[#25245f]">
              Prediksi Order Item
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              Rata-rata penjualan per item dalam {historyDays} hari terakhir
            </p>
          </div>
          <span className="rounded-full bg-[#eef1ff] px-3 py-1.5 text-[11px] font-bold text-[#3d32a5]">
            {forecastDays} hari ke depan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3">Item</th>
                <th className="px-3 py-3 text-right">Terjual</th>
                <th className="px-3 py-3 text-right">Rata-rata / hari</th>
                <th className="px-3 py-3 text-right">Prediksi Order</th>
                <th className="px-3 py-3 text-right">Harga</th>
                <th className="px-5 py-3 text-right">Prediksi Omzet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                    Menghitung prediksi...
                  </td>
                </tr>
              )}

              {!loading && !result?.items?.length && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                    Belum ada data penjualan. Prediksi akan muncul setelah ada pesanan member.
                  </td>
                </tr>
              )}

              {!loading &&
                result?.items?.map((item) => (
                  <tr key={item.product_id} className="text-xs text-slate-600 hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#25245f]">{item.name}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {item.category || 'Tanpa kategori'}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-right">{formatNumber(item.sold_qty)}</td>
                    <td className="px-3 py-3.5 text-right">{formatNumber(item.avg_per_day, 2)}</td>
                    <td className="px-3 py-3.5 text-right font-bold text-[#25245f]">
                      {formatNumber(item.predicted_qty)}
                    </td>
                    <td className="px-3 py-3.5 text-right">{formatRupiah(item.price)}</td>
                    <td className="px-5 py-3.5 text-right font-semibold">
                      {formatRupiah(item.predicted_revenue)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${cardCls} overflow-hidden`}>
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-sm font-bold text-[#25245f]">
              Perhitungan Belanja Bahan
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              Kebutuhan bahan dari resep HPP dikurangi stok saat ini
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportShopping}
            disabled={!result?.shopping?.length}
            className="flex h-9 items-center gap-2 rounded-xl border border-[#dcd9fa] bg-[#f5f4ff] px-3 text-[11px] font-bold text-[#40369d] disabled:opacity-50"
          >
            <Download size={14} />
            Export Belanja
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3">Bahan</th>
                <th className="px-3 py-3 text-right">Stok</th>
                <th className="px-3 py-3 text-right">Kebutuhan</th>
                <th className="px-3 py-3 text-right">Perlu Dibeli</th>
                <th className="px-3 py-3 text-right">Harga Satuan</th>
                <th className="px-5 py-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                    Menghitung kebutuhan belanja...
                  </td>
                </tr>
              )}

              {!loading && !result?.shopping?.length && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                    Belum ada kebutuhan belanja. Pastikan sudah ada data penjualan dan resep HPP.
                  </td>
                </tr>
              )}

              {!loading &&
                result?.shopping?.map((item) => (
                  <tr key={item.material_id} className="text-xs text-slate-600 hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#25245f]">{item.name}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {item.unit}
                        {!item.available && ' · bahan tidak ditemukan'}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-right">{formatNumber(item.stock, 2)}</td>
                    <td className="px-3 py-3.5 text-right">{formatNumber(item.required, 2)}</td>
                    <td className="px-3 py-3.5 text-right font-bold text-[#25245f]">
                      {formatNumber(item.buy_qty, 2)}
                    </td>
                    <td className="px-3 py-3.5 text-right">{formatRupiah(item.unit_cost)}</td>
                    <td className="px-5 py-3.5 text-right font-semibold">
                      {formatRupiah(item.subtotal)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-6">
          <span className="text-[11px] font-bold text-slate-500">
            Total perkiraan belanja
          </span>
          <span className="text-base font-extrabold text-[#3d32a5]">
            {formatRupiah(result?.totals?.shopping_cost)}
          </span>
        </div>
      </section>

      <div className="flex items-center gap-2 text-[10px] text-slate-400">
        <CheckCircle2 size={13} />
        Prediksi dan perhitungan belanja dihitung oleh backend dari histori pesanan item.
      </div>
    </div>
  )
}
