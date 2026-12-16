function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Export PDF tanpa library tambahan: buka jendela cetak yang sudah
// diformat, lalu pengguna menyimpannya sebagai PDF.
export function exportReportToPdf({
  title,
  subtitle,
  columns = [],
  rows = [],
  footer = '',
}) {
  const win = window.open('', '_blank', 'width=980,height=720')

  if (!win) {
    window.alert(
      'Popup diblokir browser. Izinkan popup untuk mengekspor PDF.'
    )
    return false
  }

  const header = columns
    .map((column) => `<th>${escapeHtml(column.label)}</th>`)
    .join('')

  const body = rows
    .map(
      (row) =>
        `<tr>${columns
          .map(
            (column) =>
              `<td>${escapeHtml(
                column.value ? column.value(row) : row[column.key]
              )}</td>`
          )
          .join('')}</tr>`
    )
    .join('')

  const printedAt = new Date().toLocaleString('id-ID')

  win.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(title)}</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 32px; font-family: Arial, Helvetica, sans-serif; color: #1d1d47; }
      h1 { margin: 0; font-size: 20px; }
      .subtitle { margin: 6px 0 0; color: #64748b; font-size: 12px; }
      .meta { margin: 18px 0 14px; font-size: 10px; color: #94a3b8; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th { background: #1d1d47; color: #fff; text-align: left; padding: 9px 10px; }
      td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; }
      tr:nth-child(even) td { background: #f8fafc; }
      .footer { margin-top: 14px; font-size: 11px; font-weight: bold; color: #1d1d47; }
      .note { margin-top: 22px; font-size: 9px; color: #94a3b8; }
      @media print { body { margin: 16px; } }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(title)}</h1>
    ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ''}
    <p class="meta">Dicetak: ${escapeHtml(printedAt)}</p>
    <table>
      <thead><tr>${header}</tr></thead>
      <tbody>${body}</tbody>
    </table>
    ${footer ? `<p class="footer">${escapeHtml(footer)}</p>` : ''}
    <p class="note">BIRONA Management System</p>
    <script>window.onload = function () { window.focus(); window.print(); }</script>
  </body>
</html>`)

  win.document.close()

  return true
}
