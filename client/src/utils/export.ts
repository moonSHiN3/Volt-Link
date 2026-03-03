export function exportToCSV(data: Record<string, string | number>[], filename: string) {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);

  const rows = data.map(row =>
    headers.map(header => {
      const cell = String(row[header]) || '-';
      return `"${cell.replace(/"/g, '""')}"`;
    }).join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToExcel(data: Record<string, string | number>[], filename: string) {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);

  const htmlContent = `<html><head><meta charset="utf-8"><style>
    table{border-collapse:collapse;width:100%}
    th,td{border:1px solid #ddd;padding:8px;text-align:left}
    th{background:#f2f2f2;font-weight:bold}
    .compliant{background:#d4edda}.pending{background:#fff3cd}.non_compliant{background:#f8d7da}
  </style></head><body><table><thead><tr>
    ${headers.map(h => `<th>${h}</th>`).join('')}
  </tr></thead><tbody>${data.map(row => `
    <tr class="${row['Status'] || ''}">
      ${headers.map(h => `<td>${row[h]}</td>`).join('')}
    </tr>`).join('')}
  </tbody></table></body></html>`;

  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.xls`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
