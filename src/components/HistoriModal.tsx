import React, { useState } from 'react';
import { ActivityLog, User } from '../types';
import { formatDateTimeIndo } from '../utils/helpers';
import { History, Search, ShieldCheck, Building2, Clock, ArrowLeft, Trash2 } from 'lucide-react';

interface HistoriModalProps {
  currentUser: User;
  logs: ActivityLog[];
  onClose: () => void;
  onDeleteLog: (logId: string) => void;
  onClearLogs: () => void;
}

export const HistoriModal: React.FC<HistoriModalProps> = ({
  currentUser,
  logs,
  onClose,
  onDeleteLog,
  onClearLogs,
}) => {
  const [search, setSearch] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isAdmin = currentUser.role === 'admin';

  const roleFilteredLogs = isAdmin
    ? logs
    : logs.filter(
        log =>
          log.userId === currentUser.id ||
          (log.role === 'user' && log.userName.toLowerCase() === currentUser.namaIdentitas.toLowerCase())
      );

  const filteredLogs = roleFilteredLogs.filter(log => {
    const matchesSearch = 
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.detail.toLowerCase().includes(search.toLowerCase()) ||
      log.userName.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
      <div className="card border rounded-2 shadow-xs bg-white mx-auto" style={{ maxWidth: '960px' }}>
        <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
              onClick={onClose}
            >
              <ArrowLeft size={16} />
              <span>Kembali</span>
            </button>
            <h5 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2 ms-2">
              {/* <History size={20} className="text-primary" /> */}
              <span>
                {isAdmin ? 'Histori Aktivitas Pengguna & Sistem' : 'Histori Aktivitas Akun Anda'}
              </span>
            </h5>
          </div>

          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-light text-secondary border small">
              {filteredLogs.length} Catatan
            </span>

            {isAdmin && logs.length > 0 && (
              confirmClearAll ? (
                <div className="d-inline-flex align-items-center gap-1">
                  <button
                    type="button"
                    className="btn btn-danger btn-sm py-1 px-2 fw-semibold"
                    onClick={() => {
                      onClearLogs();
                      setConfirmClearAll(false);
                    }}
                  >
                    Ya, Hapus Semua
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm py-1 px-2"
                    onClick={() => setConfirmClearAll(false)}
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1 py-1 px-2"
                  onClick={() => setConfirmClearAll(true)}
                >
                  {/* <Trash2 size={14} /> */}
                  <span>Hapus Semua</span>
                </button>
              )
            )}
          </div>
        </div>

        <div className="card-body p-4">
          {/* Search Input */}
          <div className="input-group mb-3">
            <span className="input-group-text bg-light">
              <Search size={16} className="text-muted" />
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Cari histori aktivitas (buat order, status, jadwal, dll)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Timeline List */}
          <div className="list-group list-group-flush border rounded-3 overflow-hidden">
            {filteredLogs.length === 0 ? (
              <div className="p-4 text-center text-muted">
                <Clock size={32} className="mx-auto mb-2 opacity-50" />
                <p className="mb-0">Tidak ada catatan histori aktivitas yang cocok.</p>
              </div>
            ) : (
              filteredLogs.map(log => (
                <div key={log.id} className="list-group-item p-3">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      {log.role === 'admin' ? (
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle small">
                          <ShieldCheck size={12} className="inline me-1" /> Admin
                        </span>
                      ) : (
                        <span className="badge bg-info-subtle text-info border border-info-subtle small">
                          <Building2 size={12} className="inline me-1" /> Perusahaan
                        </span>
                      )}
                      <strong className="text-dark small">{log.userName}</strong>
                      <span className="badge bg-light text-secondary border small">{log.action}</span>
                    </div>
                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                      <span className="text-muted small" style={{ fontSize: '0.72rem' }}>
                        {formatDateTimeIndo(log.timestamp)}
                      </span>
                      {isAdmin && (
                        confirmDeleteId === log.id ? (
                          <div className="d-inline-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-danger btn-sm py-0 px-2"
                              style={{ fontSize: '0.72rem' }}
                              onClick={() => {
                                onDeleteLog(log.id);
                                setConfirmDeleteId(null);
                              }}
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm py-0 px-2"
                              style={{ fontSize: '0.72rem' }}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm p-1 border-0"
                            title="Hapus catatan histori ini"
                            onClick={() => setConfirmDeleteId(log.id)}
                          >
                            {/* <Trash2 size={13} /> */}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                  <p className="mb-0 text-secondary small ps-1">
                    {log.detail}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
