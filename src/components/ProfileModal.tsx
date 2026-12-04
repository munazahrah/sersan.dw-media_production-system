import React, { useState } from 'react';
import { User } from '../types';
import { formatDateIndo } from '../utils/helpers';
import { 
  Lock, 
  Mail, 
  Phone,
  ArrowLeft
} from 'lucide-react';

interface ProfileModalProps {
  user: User;
  onClose: () => void;
  onUpdatePassword: (userId: string, newPass: string, oldPass?: string) => Promise<{ success: boolean; message: string }>;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  user,
  onClose,
  onUpdatePassword,
}) => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (user.role === 'user' && !oldPassword.trim()) {
      setFeedback({ type: 'error', text: 'Silakan masukkan password lama Anda untuk verifikasi.' });
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setFeedback({ type: 'error', text: 'Password baru minimal 6 karakter.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Konfirmasi password baru tidak cocok.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onUpdatePassword(user.id, newPassword, user.role === 'user' ? oldPassword : undefined);
      if (res.success) {
        setFeedback({ type: 'success', text: res.message });
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setFeedback({ type: 'error', text: res.message });
      }
    } catch (err) {
      console.error('Update password error:', err);
      setFeedback({ type: 'error', text: 'Gagal terhubung ke server saat memperbarui password.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
      <div className="card border rounded-2 shadow-xs bg-white mx-auto" style={{ maxWidth: '880px' }}>
        <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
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
              <span>Profil</span>
            </h5>
          </div>
        </div>

        <div className="card-body p-4">
          {/* Header User Card (Tanpa Avatar / Foto) */}
          <div className="card bg-light border p-3 mb-4 rounded-2">
            <h5 className="fw-bolder text-dark mb-1">{user.namaIdentitas}</h5>
            <div className="text-secondary small">{user.divisi}</div>
          </div>

          {/* SYARAT KHUSUS PROFIL: NAMA IDENTITAS TIDAK BISA DIPERBARUI */}
          <div className="mb-4">
            <label className="form-label fw-bold text-dark d-flex align-items-center justify-content-between mb-1">
              <span>Nama Identitas</span>
              <span className="badge bg-secondary-subtle text-danger border border-danger-subtle small fw-medium d-flex align-items-center gap-1">
                <Lock size={12} /> Terkunci 
              </span>
            </label>
            <div className="input-group">
              <span className="input-group-text bg-light text-muted border-end-0">
                <Lock size={16} className="text-danger" />
              </span>
              <input
                type="text"
                className="form-control bg-light text-dark fw-bold border-start-0"
                value={user.namaIdentitas}
                readOnly
                disabled
              />
            </div>
            <small className="text-muted d-block mt-1" style={{ fontSize: '0.78rem' }}>
              Sesuai ketentuan sistem Sersan.DW Media, nama identitas akun resmi diverifikasi oleh manajemen dan tidak dapat diubah sendiri.
            </small>
          </div>

          {/* Other Profile Info */}
          <div className="row g-3 mb-4">
            <div className="col-12 col-md-6">
              <label className="form-label small text-secondary fw-semibold">Username Akun</label>
              <input type="text" className="form-control bg-light" value={user.username} readOnly />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label small text-secondary fw-semibold">Divisi</label>
              <input type="text" className="form-control bg-light" value={user.divisi} readOnly />
            </div>
            {user.role !== 'admin' && (
              <>
                <div className="col-12 col-md-6">
                  <label className="form-label small text-secondary fw-semibold">
                    <Mail size={13} className="inline me-1" /> Email Resmi
                  </label>
                  <input type="text" className="form-control bg-light" value={user.email || '-'} readOnly />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small text-secondary fw-semibold">
                    <Phone size={13} className="inline me-1" /> Nomor Kontak
                  </label>
                  <input type="text" className="form-control bg-light" value={user.nomorHP || '-'} readOnly />
                </div>
              </>
            )}
          </div>

          {/* PENGATURAN KEAMANAN PASSWORD */}
          <div className="card border p-3 rounded-3 bg-white">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <h6 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                <span>Perbarui Password</span>
              </h6>
              <span className="small text-muted">
                Terakhir diubah: {formatDateIndo(user.lastPasswordChange)}
              </span>
            </div>

            {feedback && (
              <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-danger'} py-2 small mb-3`}>
                {feedback.text}
              </div>
            )}

            {/* Password Form */}
            <form onSubmit={handlePasswordSubmit}>
              <div className="row g-2 mb-3">
                {user.role === 'user' && (
                  <div className="col-12">
                    <label className="form-label small text-secondary fw-semibold">
                      Password Lama <span className="text-danger">*</span>
                    </label>
                    <input
                      type="password"
                      className="form-control form-control-sm"
                      placeholder="Masukkan password lama untuk verifikasi"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      disabled={isSubmitting}
                      required
                    />
                  </div>
                )}
                <div className="col-12 col-md-6">
                  <label className="form-label small text-secondary fw-semibold">
                    Password Baru <span className="text-danger">*</span>
                  </label>
                  <input
                    type="password"
                    className="form-control form-control-sm"
                    placeholder="Masukkan password baru (min 6 karakter)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small text-secondary fw-semibold">
                    Konfirmasi Password Baru <span className="text-danger">*</span>
                  </label>
                  <input
                    type="password"
                    className="form-control form-control-sm"
                    placeholder="Ulangi password baru"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-primary btn-sm fw-semibold px-3"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Perbarui Password'}
                </button>
              </div>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
};