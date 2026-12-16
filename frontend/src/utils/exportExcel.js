import * as XLSX from 'xlsx'

export function exportRowsToExcel(rows, { sheetName = 'Data', fileName = 'data', columns } = {}) {
  if (!Array.isArray(rows) || rows.length === 0) return false

  const normalized = rows.map((row) => {
    if (!columns) return row

    return Object.fromEntries(
      columns.map((column) => [
        column.label,
        typeof column.value === 'function' ? column.value(row) : row[column.key],
      ]),
    )
  })

  const worksheet = XLSX.utils.json_to_sheet(normalized)

  if (columns) {
    worksheet['!cols'] = columns.map((column) => ({
      wch: Math.max(String(column.label).length + 2, column.width || 14),
    }))
  }

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31))
  XLSX.writeFile(workbook, `${fileName}.xlsx`)

  return true
}

export function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

export function formatNumber(value, digits = 0) {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: digits,
  }).format(Number(value) || 0)
}
