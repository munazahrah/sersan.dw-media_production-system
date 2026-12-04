import React, { useState, useEffect } from 'react';
import { DeletedItem, User, OrderGrafis, JadwalShooting, ShowcaseItem } from '../types';
import { 
  Trash2, 
  RotateCcw, 
  AlertTriangle, 
  Search, 
  ShieldAlert,
  CheckCircle2
} from 'lucide-react';
import { PaginationBar } from './PaginationBar';

const RECYCLE_ITEMS_PER_PAGE = 20;

interface RecycleViewProps {
  currentUser: User;
  items: DeletedItem[];
  onRestore: (item: DeletedItem) => void;
  onPermanentDelete: (item: DeletedItem) => void;
}

export const RecycleView: React.FC<RecycleViewProps> = ({
  currentUser,
  items,
  onRestore,
  onPermanentDelete,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [confirmAction, setConfirmAction] = useState<{ id: string; type: 'restore' | 'delete' } | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const isAdmin = currentUser.role === 'admin';

  // Helper format datetime like "03/11/2026 15:01" as seen in screenshot
  const formatDateTimeTable = (dtStr: string) => {
    if (!dtStr) return '-';
    try {
      const d = new Date(dtStr);
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      return `${day}/${month}/${year} ${hours}:${minutes}`;
    } catch {
      return dtStr;
    }
  };

  const filteredItems = items.filter(item => {
    const term = searchTerm.toLowerCase();
    const judul = item.judul.toLowerCase();
    const ket = item.keterangan.toLowerCase();
    const by = item.deletedBy.toLowerCase();
    return judul.includes(term) || ket.includes(term) || by.includes(term);
  });

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / RECYCLE_ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * RECYCLE_ITEMS_PER_PAGE;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + RECYCLE_ITEMS_PER_PAGE);

  const handleChangePage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(nextPage, totalPages));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
      {/* Title & Stats */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 pb-3 mb-3 border-bottom">
        <div>
          <h4 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
            {/* <Trash2 size={22} className="text-danger" /> */}
            <span>Recycle</span>
          </h4>
          <span className="text-muted small">
            Daftar keseluruhan data order grafis, jadwal shooting, dan hasil showcase yang telah dihapus.
          </span>
        </div>

        {/* Search Input Bar */}
        <div className="d-flex align-items-center gap-2" style={{ maxWidth: '320px', width: '100%' }}>
          <div className="input-group input-group-sm">
            <span className="input-group-text bg-light border-end-0">
              <Search size={14} className="text-muted" />
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="Cari subjek, deskripsi..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* RBAC Privilege Notification */}
      {isAdmin ? (
        <div className="alert alert-success d-flex align-items-center gap-2 py-2 mb-3 small">
          <CheckCircle2 size={16} className="text-success flex-shrink-0" />
          <span>
            <strong>Hak Akses Administrator Aktif:</strong><br />
            Anda dapat mengembalikan (restore) data ke database aktif atau melakukan hapus permanen (unrestore).
          </span>
        </div>
      ) : (
        <div className="alert alert-warning d-flex align-items-center gap-2 py-2 mb-3 small">
          <ShieldAlert size={16} className="text-danger flex-shrink-0" />
          <span>
            <strong>Akses Terbatas:</strong><br /> 
            Aksi pemulihan dan hapus permanen hanya dapat dilakukan oleh Admin saja. Akun perusahaan hanya memiliki hak melihat arsip terhapus.
          </span>
        </div>
      )}

      {/* ============================================================ */}
      {/* TABEL RECYCLE (PERSIS SESUAI KOLOM PADA GAMBAR REFERENSI)    */}
      {/* Kolom: No. | Kategori | Subjek | Deskripsi | Permintaan Dari | Dikerjakan Oleh | Status | Tanggal Jam | Aksi */}
      {/* ============================================================ */}
      <div className="card border rounded-2 shadow-xs bg-white overflow-hidden">
        <div className="table-responsive">
          <table className="table table-bordered align-top mb-0">
            <thead className="text-center align-middle table-light fs-7 text-dark fw-bold border-bottom">
              <tr>
                <th scope="col" className="text-center" style={{ width: '50px' }}>No.</th>
                <th scope="col" className="text-center" style={{ width: '110px' }}>Kategori</th>
                <th scope="col" style={{ width: '180px' }}>Subjek</th>
                <th scope="col">Deskripsi</th>
                <th scope="col" style={{ width: '150px' }}>Permintaan Dari</th>
                <th scope="col" style={{ width: '150px' }}>Dikerjakan Oleh</th>
                <th scope="col" className="text-center" style={{ width: '90px' }}>Status</th>
                <th scope="col" style={{ width: '120px' }}>Tanggal Jam</th>
                {isAdmin && (
                  <th scope="col" className="text-center align-middle" style={{ width: '160px' }}>Aksi</th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="text-center py-5 text-muted small">
                    Recycle Bin kosong (tidak ada data terhapus).
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const isOrder = item.type === 'order';
                  const isShooting = item.type === 'shooting';
                  const isShowcase = item.type === 'showcase';
                  const orderData = isOrder ? (item.data as OrderGrafis) : null;
                  const shootingData = isShooting ? (item.data as JadwalShooting) : null;
                  const showcaseData = isShowcase ? (item.data as ShowcaseItem) : null;

                  // 1. Kategori display (e.g. FEED VIDEO, REELS, JADWAL SHOOTING, SHOWCASE)
                  const kategoriText = isOrder
                    ? (orderData?.produk.toUpperCase() || 'FEED VIDEO')
                    : isShooting
                      ? 'JADWAL SHOOTING'
                      : `SHOWCASE (${showcaseData?.mediaType === 'video' ? 'VIDEO' : 'DESAIN'})`;

                  // 2. Subjek display
                  const subjekText = item.judul;

                  // 3. Deskripsi display
                  const deskripsiText = isOrder
                    ? (orderData?.keterangan || item.keterangan || '-')
                    : isShooting
                      ? `${shootingData?.keterangan || '-'} [Lokasi: ${shootingData?.lokasi || '-'}]`
                      : `${showcaseData?.caption || item.keterangan || '-'} [${showcaseData?.platform || '-'}${showcaseData?.postUrl ? ` • ${showcaseData.postUrl}` : ''}]`;

                  // 4. Permintaan Dari display
                  const permintaanDari = isOrder
                    ? (orderData?.namaPerusahaan || orderData?.dibuatOleh || 'Dimas Ayuna')
                    : isShooting
                      ? (shootingData?.dibuatOleh || 'Admin')
                      : (showcaseData?.namaPerusahaan || showcaseData?.publishedBy || 'Admin');

                  // 5. Dikerjakan Oleh display
                  const dikerjakanOleh = isOrder
                    ? (orderData?.dikerjakanOleh || '')
                    : isShooting
                      ? (shootingData?.picTeam || '')
                      : (showcaseData?.dikerjakanOleh || '');

                  // 6. Status display
                  const statusText = isOrder
                    ? (orderData?.status === 'Order' ? 'NEW' : orderData?.status.toUpperCase() || 'NEW')
                    : isShooting
                      ? (shootingData?.status.toUpperCase() || 'NEW')
                      : showcaseData?.revisionNote
                        ? 'REVISI'
                        : showcaseData?.revisionStage === 'completed'
                          ? 'SELESAI'
                          : showcaseData?.revisionStage === 'user_approved_awaiting_upload'
                            ? 'BELUM UPLOAD'
                            : 'SHOWCASE';

                  // 7. Tanggal Jam display
                  const tanggalJamText = formatDateTimeTable(item.deletedAt);

                  return (
                    <tr key={item.id}>
                      {/* 1. No. */}
                      <td className="text-center text-muted fw-bold small pt-3">
                        {startIndex + idx + 1}
                      </td>

                      {/* 2. Kategori */}
                      <td className="text-center text-uppercase fw-bold small text-secondary pt-3" style={{ fontSize: '0.78rem', lineHeight: '1.2' }}>
                        {kategoriText}
                      </td>

                      {/* 3. Subjek */}
                      <td className="fw-semibold text-dark small pt-3" style={{ fontSize: '0.82rem', lineHeight: '1.3' }}>
                        {subjekText}
                      </td>

                      {/* 4. Deskripsi */}
                      <td className="small text-secondary pt-3 font-monospace" style={{ fontSize: '0.75rem', lineHeight: '1.4', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                        {deskripsiText}
                      </td>

                      {/* 5. Permintaan Dari */}
                      <td className="small text-dark fw-medium pt-3" style={{ fontSize: '0.80rem' }}>
                        {permintaanDari}
                      </td>

                      {/* 6. Dikerjakan Oleh */}
                      <td className="small text-secondary pt-3" style={{ fontSize: '0.80rem' }}>
                        {dikerjakanOleh || ''}
                      </td>

                      {/* 7. Status */}
                      <td className="text-center small fw-bold text-uppercase pt-3" style={{ fontSize: '0.75rem' }}>
                        <span className="badge bg-light text-dark border">
                          {statusText}
                        </span>
                      </td>

                      {/* 8. Tanggal Jam */}
                      <td className="small text-muted text-nowrap pt-3" style={{ fontSize: '0.75rem' }}>
                        {tanggalJamText}
                      </td>

                      {/* 9. Aksi (Hanya Ditampilkan untuk Administrator) */}
                      {isAdmin && (
                        <td className="text-end pt-3">
                          {confirmAction?.id === item.id ? (
                            <div className="d-inline-flex align-items-center gap-1 flex-wrap justify-content-end">
                              {confirmAction.type === 'restore' ? (
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm py-1 px-2 fw-semibold"
                                  onClick={() => {
                                    onRestore(item);
                                    setConfirmAction(null);
                                  }}
                                >
                                  Ya, Restore
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm py-1 px-2 fw-semibold"
                                  onClick={() => {
                                    onPermanentDelete(item);
                                    setConfirmAction(null);
                                  }}
                                >
                                  Ya, Hapus
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm py-1 px-2"
                                onClick={() => setConfirmAction(null)}
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="btn-group btn-group-sm">
                              {/* Tombol Restore / Pulihkan */}
                              <button
                                type="button"
                                className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-1 py-1 px-2"
                                title="Kembalikan data ke database aktif"
                                onClick={() => setConfirmAction({ id: item.id, type: 'restore' })}
                              >
                                <RotateCcw size={12} />
                                <span>Restore</span>
                              </button>

                              {/* Tombol Hapus Permanen */}
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1 py-1 px-2"
                                title="Hapus permanen"
                                onClick={() => setConfirmAction({ id: item.id, type: 'delete' })}
                              >
                                <AlertTriangle size={12} />
                                <span>Hapus</span>
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredItems.length > 0 && (
        <PaginationBar
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={handleChangePage}
          ariaLabel="Pagination Recycle"
        />
      )}
    </div>
  );
};