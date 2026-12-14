/**
 * Dynamically imports SheetJS (`xlsx`) on demand so initial page loads stay small,
 * and exports structured row arrays as a real `.xlsx` Excel workbook.
 */
export async function exportToExcel({ rows, sheetName = 'Sheet1', filename = 'export.xlsx' }) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('No data available to export');
  }

  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Auto-fit column widths nicely based on header and cell content length
  const headers = Object.keys(rows[0]);
  worksheet['!cols'] = headers.map((header) => {
    const maxLen = rows.reduce((max, row) => {
      const val = row[header] == null ? '' : String(row[header]);
      return Math.max(max, val.length);
    }, header.length);
    return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
  });

  const workbook = XLSX.utils.book_new();
  const safeSheet = String(sheetName).slice(0, 31).replace(/[\\/?*[\]]/g, '_') || 'Sheet1';
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheet);

  const finalName = filename.toLowerCase().endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, finalName);
}
