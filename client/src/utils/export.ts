import { ChargingLog } from '@/shared/mock-data-logs';

export function exportToCSV(logs: ChargingLog[], filename: string) {
  const headers = [
    'Vehicle ID', 'Driver', 'Station', 'Status',
    'Energy (kWh)', 'Cost (₹)', 'Potential Loss (₹)', 'Date & Time', 'Decline Reason'
  ];

  const rows = logs.map(log => [
    log.vehicleId,
    log.driver.name,
    log.station,
    log.status.charAt(0).toUpperCase() + log.status.slice(1),
    log.energy.toFixed(1),
    log.cost.toFixed(2),
    log.potentialLoss?.toFixed(2) || '-',
    new Date(log.timestamp).toLocaleString('en-IN'),
    log.declineReason || '-',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');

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

export function exportToExcel(logs: ChargingLog[], filename: string) {
  const htmlContent = `<html><head><meta charset="utf-8"><style>
    table{border-collapse:collapse;width:100%}
    th,td{border:1px solid #ddd;padding:8px;text-align:left}
    th{background:#f2f2f2;font-weight:bold}
    .accepted{background:#d4edda}.pending{background:#fff3cd}.declined{background:#f8d7da}
  </style></head><body><table><thead><tr>
    <th>Vehicle ID</th><th>Driver</th><th>Station</th><th>Status</th>
    <th>Energy (kWh)</th><th>Cost (₹)</th><th>Potential Loss (₹)</th>
    <th>Date &amp; Time</th><th>Decline Reason</th>
  </tr></thead><tbody>${logs.map(log => `
    <tr class="${log.status}">
      <td>${log.vehicleId}</td><td>${log.driver.name}</td><td>${log.station}</td>
      <td>${log.status.charAt(0).toUpperCase() + log.status.slice(1)}</td>
      <td>${log.energy.toFixed(1)}</td><td>₹${log.cost.toFixed(2)}</td>
      <td>${log.potentialLoss ? `₹${log.potentialLoss.toFixed(2)}` : '-'}</td>
      <td>${new Date(log.timestamp).toLocaleString('en-IN')}</td>
      <td>${log.declineReason || '-'}</td>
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
