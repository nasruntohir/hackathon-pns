import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Coins,
  Download,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react'

import {
  formatRupiah,
  formatNumber,
  exportRowsToExcel,
} from '../../utils/exportExcel'
import {
  createOperationalCost,
  deleteHppRecipe,
  deleteOperationalCost,
  getHpp,
  getInventory,
  saveHppRecipe,
} from '../service/stockService'
import { getMenus } from '../service/menuService'

const cardCls =
  'rounded-[22px] border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(28,20,99,0.07)]'

const inputCls =
  'h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700 outline-none transition focus:border-[#4f46c8] focus:bg-white'

const EMPTY_OPERATIONAL = { name: '', amount: '' }

const EMPTY_RECIPE = {
  menuId: '',
  menuName: '',
  price: '',
  operationalCost: '',
  ingredients: [{ material_id: '', qty: '' }],
}

export default function ManagerHPP() {
  const [products, setProducts] = useState([])
  const [materials, setMaterials] = useState([])
  const [hpp, setHpp] = useState(null)
  const [allocation, setAllocation] = useState('equal')
  const [recipe, setRecipe] = useState(EMPTY_RECIPE)
  const [operational, setOperational] = useState(EMPTY_OPERATIONAL)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingCost, setSavingCost] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const productMap = useMemo(
    () => new Map(products.map((product) => [String(product.id), product])),
    [products],
  )
  const materialMap = useMemo(
    () => new Map(materials.map((material) => [String(material.id), material])),
    [materials],
  )

  async function load() {
    setLoading(true)
    setError('')

    try {
      const [materialData, hppData, menuData] = await Promise.all([
        getInventory({ kind: 'bahan' }),
        getHpp(allocation),
        getMenus(),
      ])

      setMaterials(materialData)
      setHpp(hppData)
      setProducts(menuData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allocation])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])

  function setRecipeField(key, value) {
    setRecipe((state) => ({ ...state, [key]: value }))
  }

  function handleProductChange(menuId) {
    const product = productMap.get(String(menuId))

    setRecipe((state) => ({
      ...state,
      menuId,
      menuName: product?.name || state.menuName,
      price: product ? String(product.price ?? '') : state.price,
    }))
  }

  function setIngredient(index, key, value) {
    setRecipe((state) => ({
      ...state,
      ingredients: state.ingredients.map((ingredient, position) =>
        position === index ? { ...ingredient, [key]: value } : ingredient,
      ),
    }))
  }

  function addIngredientRow() {
    setRecipe((state) => ({
      ...state,
      ingredients: [...state.ingredients, { material_id: '', qty: '' }],
    }))
  }

  function removeIngredientRow(index) {
    setRecipe((state) => ({
      ...state,
      ingredients: state.ingredients.filter(
        (_, position) => position !== index,
      ),
    }))
  }

  function resetRecipe() {
    setRecipe(EMPTY_RECIPE)
    setError('')
  }

  async function handleSaveRecipe(event) {
    event.preventDefault()
    setError('')

    if (!recipe.menuId) {
      setError('Pilih item/menu terlebih dahulu.')
      return
    }

    const ingredients = recipe.ingredients
      .filter((ingredient) => ingredient.material_id && Number(ingredient.qty) > 0)
      .map((ingredient) => ({
        material_id: ingredient.material_id,
        qty: Number(ingredient.qty),
      }))

    if (!ingredients.length) {
      setError('Tambahkan minimal 1 bahan dengan jumlah lebih dari 0.')
      return
    }

    setSaving(true)

    try {
      await saveHppRecipe({
        menu_id: recipe.menuId,
        menu_name: recipe.menuName || productMap.get(recipe.menuId)?.name || 'Menu',
        price: Number(recipe.price) || 0,
        ingredients,
        ...(allocation === 'manual'
          ? {
              operational_cost:
                recipe.operationalCost === ''
                  ? null
                  : Number(recipe.operationalCost) || 0,
            }
          : {}),
      })

      setNotice('Resep HPP berhasil disimpan.')
      resetRecipe()
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function handleEditRecipe(row) {
    setRecipe({
      menuId: row.menu_id,
      menuName: row.menu_name,
      price: String(row.price),
      operationalCost:
        row.operational_cost !== null && row.operational_cost !== undefined
          ? String(row.operational_cost)
          : '',
      ingredients: row.ingredients.map((ingredient) => ({
        material_id: ingredient.material_id,
        qty: String(ingredient.qty),
      })),
    })

    window.scrollTo({ top: 320, behavior: 'smooth' })
  }

  async function handleDeleteRecipe(row) {
    if (!window.confirm(`Hapus resep ${row.menu_name}?`)) return

    setError('')

    try {
      await deleteHppRecipe(row.menu_id)
      setNotice(`Resep ${row.menu_name} berhasil dihapus.`)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleAddOperational(event) {
    event.preventDefault()
    setError('')

    if (!operational.name.trim()) {
      setError('Nama biaya operasional wajib diisi.')
      return
    }

    setSavingCost(true)

    try {
      await createOperationalCost({
        name: operational.name.trim(),
        amount: Number(operational.amount) || 0,
      })
      setOperational(EMPTY_OPERATIONAL)
      setNotice('Biaya operasional berhasil ditambahkan.')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingCost(false)
    }
  }

  async function handleDeleteOperational(cost) {
    if (!window.confirm(`Hapus biaya ${cost.name}?`)) return

    setError('')

    try {
      await deleteOperationalCost(cost.id)
      setNotice(`Biaya ${cost.name} berhasil dihapus.`)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  function handleExport() {
    if (!hpp?.rows?.length) return

    exportRowsToExcel(hpp.rows, {
      sheetName: 'HPP',
      fileName: `hpp-${new Date().toISOString().slice(0, 10)}`,
      columns: [
        { label: 'Menu', key: 'menu_name', width: 28 },
        { label: 'Harga Jual', key: 'price', width: 14 },
        { label: 'Biaya Bahan', key: 'material_cost', width: 14 },
        { label: 'Biaya Operasional', key: 'operational_cost', width: 16 },
        { label: 'HPP', key: 'hpp', width: 14 },
        { label: 'Margin', key: 'margin', width: 14 },
        { label: 'Margin (%)', key: 'margin_percent', width: 12 },
      ],
    })
  }

  const stats = [
    {
      label: 'Total Biaya Bahan',
      value: formatRupiah(hpp?.totals?.material_cost),
      icon: Layers,
      tone: 'bg-[#eef1ff] text-[#3d32a5]',
    },
    {
      label: 'Biaya Operasional / Item',
      value: formatRupiah(hpp?.equal_share),
      icon: Coins,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Total HPP',
      value: formatRupiah(hpp?.totals?.hpp),
      icon: Calculator,
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Margin',
      value: formatRupiah(hpp?.totals?.margin),
      icon: TrendingUp,
      tone: 'bg-emerald-50 text-emerald-700',
    },
  ]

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
              <Calculator size={23} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7774a8]">
                Harga Pokok Produksi
              </p>
              <h1 className="mt-1 text-xl font-bold text-[#1d1d47]">
                HPP & Biaya Operasional
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Rumus HPP dihitung di backend dari resep bahan dan biaya operasional.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={allocation}
              onChange={(event) => setAllocation(event.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600"
            >
              <option value="equal">Operasional rata per item</option>
              <option value="manual">Operasional manual per resep</option>
            </select>
            <button
              type="button"
              onClick={handleExport}
              disabled={!hpp?.rows?.length}
              className="flex h-10 items-center gap-2 rounded-xl border border-[#dcd9fa] bg-[#f5f4ff] px-4 text-xs font-bold text-[#40369d] transition hover:bg-[#eae8ff] disabled:opacity-50"
            >
              <Download size={15} />
              Export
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

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={15} />
          {notice}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
          <AlertTriangle size={15} />
          {error}
        </div>
      )}

      <section className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className={`${cardCls} p-5 sm:p-6`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#25245f]">
                {recipe.menuId ? 'Ubah Resep HPP' : 'Tambah Resep HPP'}
              </h2>
              <p className="mt-1 text-[11px] text-slate-400">
                Tentukan kebutuhan bahan per porsi item.
              </p>
            </div>
            {recipe.menuId && (
              <button
                type="button"
                onClick={resetRecipe}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500"
                aria-label="Batal"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <form onSubmit={handleSaveRecipe} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Item / Menu
                </label>
                <select
                  value={recipe.menuId}
                  onChange={(event) => handleProductChange(event.target.value)}
                  className={inputCls}
                >
                  <option value="">Pilih item...</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Harga jual
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={recipe.price}
                  onChange={(event) => setRecipeField('price', event.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-slate-600">
                  Kebutuhan bahan
                </p>
                <button
                  type="button"
                  onClick={addIngredientRow}
                  className="flex h-7 items-center gap-1 rounded-lg border border-[#dcd9fa] bg-white px-2 text-[10px] font-bold text-[#40369d]"
                >
                  <Plus size={12} />
                  Bahan
                </button>
              </div>

              <div className="mt-2 space-y-2">
                {recipe.ingredients.map((ingredient, index) => {
                  const material = materialMap.get(ingredient.material_id)
                  const subtotal =
                    (Number(ingredient.qty) || 0) * (material?.unit_cost || 0)

                  return (
                    <div
                      key={index}
                      className="grid grid-cols-[1fr_88px_84px_28px] items-center gap-2"
                    >
                      <select
                        value={ingredient.material_id}
                        onChange={(event) =>
                          setIngredient(index, 'material_id', event.target.value)
                        }
                        className={inputCls}
                      >
                        <option value="">Pilih bahan...</option>
                        {materials.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.unit})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={ingredient.qty}
                        onChange={(event) =>
                          setIngredient(index, 'qty', event.target.value)
                        }
                        placeholder="Qty"
                        className={inputCls}
                      />
                      <div className="text-right text-[10px] font-semibold text-slate-500">
                        {formatRupiah(subtotal)}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeIngredientRow(index)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-500"
                        aria-label="Hapus bahan"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )
                })}
              </div>

              {!materials.length && (
                <p className="mt-2 text-[10px] text-amber-600">
                  Belum ada stok bahan. Tambahkan bahan pada menu Input Stok terlebih dahulu.
                </p>
              )}
            </div>

            {allocation === 'manual' && (
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Biaya operasional per item (opsional)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={recipe.operationalCost}
                  onChange={(event) =>
                    setRecipeField('operationalCost', event.target.value)
                  }
                  placeholder="Kosongkan untuk memakai pembagian rata"
                  className={inputCls}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#3d32a5] text-sm font-bold text-white transition hover:bg-[#342a91] disabled:opacity-60"
            >
              {saving ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving ? 'Menyimpan...' : 'Simpan Resep'}
            </button>
          </form>
        </div>

        <div className={`${cardCls} p-5 sm:p-6`}>
          <h2 className="text-sm font-bold text-[#25245f]">
            Biaya Operasional
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Total bulanan dibagi rata ke setiap item.
          </p>

          <form onSubmit={handleAddOperational} className="mt-3 space-y-2">
            <input
              value={operational.name}
              onChange={(event) =>
                setOperational((state) => ({ ...state, name: event.target.value }))
              }
              placeholder="Contoh: Listrik & air"
              className={inputCls}
            />
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                step="any"
                value={operational.amount}
                onChange={(event) =>
                  setOperational((state) => ({ ...state, amount: event.target.value }))
                }
                placeholder="Jumlah / bulan"
                className={inputCls}
              />
              <button
                type="submit"
                disabled={savingCost}
                className="flex h-10 shrink-0 items-center gap-1 rounded-xl bg-[#3d32a5] px-3 text-[11px] font-bold text-white disabled:opacity-60"
              >
                <Plus size={14} />
                Tambah
              </button>
            </div>
          </form>

          <div className="mt-3 space-y-2">
            {(hpp?.operational_breakdown || []).map((cost) => (
              <div
                key={cost.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#25245f]">
                    {cost.name}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {formatRupiah(cost.amount)} / bulan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteOperational(cost)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-500"
                  aria-label={`Hapus ${cost.name}`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}

            {!hpp?.operational_breakdown?.length && (
              <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-[10px] text-slate-400">
                Belum ada biaya operasional.
              </p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl bg-[#f5f4ff] px-3 py-3">
            <span className="text-[11px] font-bold text-[#40369d]">
              Total bulanan
            </span>
            <span className="text-sm font-extrabold text-[#3d32a5]">
              {formatRupiah(hpp?.total_operational)}
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-[22px] border border-[#e5e2ff] bg-[#f7f6ff] p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[#3d32a5]">
          <Calculator size={16} />
          <h2 className="text-sm font-bold">Rumus HPP (dihitung backend)</h2>
        </div>
        <div className="mt-3 grid gap-2 text-[11px] leading-relaxed text-slate-600 sm:grid-cols-2">
          <p>• {hpp?.formula?.hpp || 'HPP = biaya bahan + biaya operasional per item'}</p>
          <p>• {hpp?.formula?.material}</p>
          <p>• {hpp?.formula?.operational}</p>
          <p>• {hpp?.formula?.margin}</p>
        </div>
      </section>

      <section className={`${cardCls} overflow-hidden`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-sm font-bold text-[#25245f]">
              Hasil Perhitungan HPP
            </h2>
            <p className="mt-1 text-[11px] text-slate-400">
              {hpp?.rows?.length || 0} item dengan resep
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500"
            aria-label="Muat ulang"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3">Menu</th>
                <th className="px-3 py-3 text-right">Harga Jual</th>
                <th className="px-3 py-3 text-right">Biaya Bahan</th>
                <th className="px-3 py-3 text-right">Operasional</th>
                <th className="px-3 py-3 text-right">HPP</th>
                <th className="px-3 py-3 text-right">Margin</th>
                <th className="px-3 py-3 text-right">Margin %</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-xs text-slate-400">
                    Menghitung HPP...
                  </td>
                </tr>
              )}

              {!loading && !hpp?.rows?.length && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-xs text-slate-400">
                    Belum ada resep. Tambahkan resep di atas untuk menghitung HPP.
                  </td>
                </tr>
              )}

              {!loading &&
                hpp?.rows?.map((row) => (
                  <tr key={row.menu_id} className="text-xs text-slate-600 hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#25245f]">{row.menu_name}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {row.ingredients.length} bahan
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-right">{formatRupiah(row.price)}</td>
                    <td className="px-3 py-3.5 text-right">{formatRupiah(row.material_cost)}</td>
                    <td className="px-3 py-3.5 text-right">{formatRupiah(row.operational_cost)}</td>
                    <td className="px-3 py-3.5 text-right font-bold text-[#25245f]">
                      {formatRupiah(row.hpp)}
                    </td>
                    <td className={`px-3 py-3.5 text-right font-semibold ${row.margin >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {formatRupiah(row.margin)}
                    </td>
                    <td className={`px-3 py-3.5 text-right font-bold ${row.margin_percent >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {formatNumber(row.margin_percent, 1)}%
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditRecipe(row)}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#3b3fa8] bg-[#eef1ff] text-[#3b3fa8]"
                          aria-label={`Ubah resep ${row.menu_name}`}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecipe(row)}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-red-500 bg-red-50 text-red-600"
                          aria-label={`Hapus resep ${row.menu_name}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex items-center gap-2 text-[10px] text-slate-400">
        <Wallet size={13} />
        Nilai persediaan dan harga bahan mengikuti data pada menu Input Stok.
      </div>
    </div>
  )
}
