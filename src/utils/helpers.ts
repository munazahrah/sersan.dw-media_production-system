/**
 * SERSAN.DW MEDIA - Helper Utilities
 */

import { OrderStatus } from '../types';

export function formatDateIndo(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

export function formatDateTimeIndo(dateTimeStr: string): string {
  if (!dateTimeStr) return '-';
  try {
    const d = new Date(dateTimeStr);
    return d.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateTimeStr;
  }
}

// Convert WIB time (HH:mm) to WITA time (WIB + 1 hour)
export function convertWIBtoWITA(wibTime: string): string {
  if (!wibTime || !wibTime.includes(':')) return '10:00';
  const parts = wibTime.split(':');
  const h = parseInt(parts[0], 10);
  const m = parts[1] || '00';
  const witaH = (h + 1) % 24;
  return `${String(witaH).padStart(2, '0')}:${m}`;
}

// Badge styling mapping based on prompt specifications:
// - Order: warna biru
// - Dikerjakan: warna merah
// - Revisi: warna kuning
// - Selesai: hijau
// - Belum upload: abu muda
export function getOrderStatusBadge(status: OrderStatus): { bgClass: string; label: string; textClass: string; hex: string } {
  switch (status) {
    case 'Order':
      return { bgClass: 'bg-primary text-white', label: 'Order', textClass: 'text-white', hex: '#0d6efd' };
    case 'Dikerjakan':
      return { bgClass: 'bg-danger text-white', label: 'Dikerjakan', textClass: 'text-white', hex: '#dc3545' };
    case 'Revisi':
      return { bgClass: 'bg-warning text-dark', label: 'Revisi', textClass: 'text-dark', hex: '#ffc107' };
    case 'Selesai':
      return { bgClass: 'bg-success text-white', label: 'Selesai', textClass: 'text-white', hex: '#198754' };
    case 'Belum upload':
      return { bgClass: 'bg-secondary-subtle text-secondary-emphasis border border-secondary', label: 'Belum upload', textClass: 'text-dark', hex: '#ced4da' };
    default:
      return { bgClass: 'bg-light text-dark', label: status, textClass: 'text-dark', hex: '#6c757d' };
  }
}

// Download table data as CSV
export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const csvContent = [
    headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','),
    ...rows.map(row => 
      row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
    )
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
