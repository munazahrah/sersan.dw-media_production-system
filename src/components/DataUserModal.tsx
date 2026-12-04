import React, { useState } from "react";
import { User, OrderGrafis, UserRole } from "../types";
import { formatDateIndo } from "../utils/helpers";
import {
  ShieldCheck,
  Building2,
  PlusCircle,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
  Eye,
  EyeOff,
  Copy,
  Check,
} from "lucide-react";

interface DataUserModalProps {
  users: User[];
  orders: OrderGrafis[];
  onClose: () => void;
  onAdminResetPassword: (
    userId: string,
    newPass: string,
    reason?: string,
  ) => Promise<{ success: boolean; message: string }>;
  onAddUser: (
    userData: Omit<User, "id" | "lastPasswordChange">,
  ) => Promise<{ success: boolean; message: string; user?: User }>;
  onToggleAutoExtendCycle: (
    userId: string,
  ) => Promise<{ success: boolean; enabled: boolean; message: string }>;
  onDeleteUser: (
    userId: string,
  ) => Promise<{ success: boolean; message: string }>;
}

export const DataUserModal: React.FC<DataUserModalProps> = ({
  users,
  orders,
  onClose,
  onAdminResetPassword,
  onAddUser,
  onToggleAutoExtendCycle,
  onDeleteUser,
}) => {
  const adminUsers = users.filter((u) => u.role === "admin");
  const companyUsers = users.filter((u) => u.role === "user");
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(
    null,
  );
  const [revealedPasswordIds, setRevealedPasswordIds] = useState<
    Record<string, boolean>
  >({});
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State: Halaman Ubah Password
  const [selectedUserForPass, setSelectedUserForPass] = useState<User | null>(
    null,
  );
  const [showCurrentPassDetail, setShowCurrentPassDetail] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetReason, setResetReason] = useState(
    "Akun sudah tidak dipakai pihak perusahaan tersebut",
  );
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const toggleRevealPassword = (userId: string) => {
    setRevealedPasswordIds((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  const handleCopyPassword = async (userId: string, passValue?: string) => {
    const textToCopy = passValue || "-";
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = textToCopy;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopiedUserId(userId);
      setTimeout(() => {
        setCopiedUserId((prev) => (prev === userId ? null : prev));
      }, 2000);
    } catch (err) {
      console.error("Gagal menyalin password:", err);
    }
  };

  // State: Halaman Tambah User Baru
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [formRole, setFormRole] = useState<UserRole>("admin");
  const [formUsername, setFormUsername] = useState("");
  const [formNamaIdentitas, setFormNamaIdentitas] = useState("");
  const [formDivisi, setFormDivisi] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formNomorHP, setFormNomorHP] = useState("");
  const [formInitialPassword, setFormInitialPassword] = useState("");
  const [addUserFeedback, setAddUserFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Handle Submit Ubah Password
  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForPass) return;
    setPasswordFeedback(null);

    if (!newPassword || newPassword.length < 6) {
      setPasswordFeedback({
        type: "error",
        text: "Password minimal 6 karakter.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: "Konfirmasi password tidak cocok.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onAdminResetPassword(
        selectedUserForPass.id,
        newPassword,
        resetReason,
      );
      if (res.success) {
        setPasswordFeedback({ type: "success", text: res.message });
        setTimeout(() => {
          setSelectedUserForPass(null);
          setNewPassword("");
          setConfirmPassword("");
          setPasswordFeedback(null);
        }, 1200);
      } else {
        setPasswordFeedback({ type: "error", text: res.message });
      }
    } catch (err) {
      console.error("Admin reset password error:", err);
      setPasswordFeedback({
        type: "error",
        text: "Gagal terhubung ke server saat mengubah password.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Submit Tambah User
  const handleSubmitAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddUserFeedback(null);

    if (!formUsername.trim() || !formNamaIdentitas.trim()) {
      setAddUserFeedback({
        type: "error",
        text: "Mohon lengkapi data wajib (Username dan Nama Identitas).",
      });
      return;
    }

    if (formRole === "user" && !formNomorHP.trim()) {
      setAddUserFeedback({
        type: "error",
        text: "Mohon lengkapi Nomor Kontak / WhatsApp untuk akun User Perusahaan.",
      });
      return;
    }

    if (!formInitialPassword.trim()) {
      setAddUserFeedback({
        type: "error",
        text: "Mohon lengkapi Password.",
      });
      return;
    }

    const emailValue = formRole === "user" ? formEmail.trim() : undefined;
    const nomorHpValue = formRole === "user" ? formNomorHP.trim() : undefined;

    setIsSubmitting(true);
    try {
      const res = await onAddUser({
        username: formUsername.trim(),
        password: formInitialPassword.trim(),
        namaIdentitas: formNamaIdentitas.trim(),
        role: formRole,
        divisi:
          formDivisi.trim() ||
          (formRole === "admin" ? "Staf Produksi Kreatif" : "Klien Perusahaan"),
        ...(emailValue ? { email: emailValue } : {}),
        ...(nomorHpValue ? { nomorHP: nomorHpValue } : {}),
      });

      if (res.success) {
        setAddUserFeedback({ type: "success", text: res.message });
        setTimeout(() => {
          setShowAddUserModal(false);
          setFormUsername("");
          setFormNamaIdentitas("");
          setFormDivisi("");
          setFormEmail("");
          setFormNomorHP("");
          setFormInitialPassword("");
          setAddUserFeedback(null);
        }, 1200);
      } else {
        setAddUserFeedback({ type: "error", text: res.message });
      }
    } catch (err) {
      console.error("Add user error:", err);
      setAddUserFeedback({
        type: "error",
        text: "Gagal menyimpan akun baru ke database.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================================
  // HALAMAN BARU: UBAH PASSWORD OLEH ADMIN
  // ============================================================
  if (selectedUserForPass) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div
          className="card border rounded-2 shadow-xs bg-white mx-auto"
          style={{ maxWidth: "680px" }}
        >
          <form onSubmit={handleSubmitPassword}>
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                  onClick={() => setSelectedUserForPass(null)}
                  disabled={isSubmitting}
                >
                  <ArrowLeft size={16} />
                  <span>Kembali</span>
                </button>
                <h6 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2 ms-2">
                  <span>Ubah Password</span>
                </h6>
              </div>
            </div>

            <div className="card-body p-4">
              {/* Account overview */}
              <div className="alert alert-light border py-2 mb-3 small">
                <div>
                  <strong>Username:</strong> {selectedUserForPass.username}
                </div>
                <div>
                  <strong>Role:</strong>{" "}
                  {selectedUserForPass.role === "admin"
                    ? "Administrator"
                    : "User Perusahaan"}
                </div>
                <div className="mt-2 pt-2 border-top d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div>
                    <strong>Password Terakhir:</strong>{" "}
                    <code className="bg-white border rounded px-2 py-0.5 text-dark fw-bold">
                      {showCurrentPassDetail
                        ? selectedUserForPass.password ||
                          "(Belum diatur / silakan simpan password baru)"
                        : "••••••••"}
                    </code>
                    <span
                      className="text-muted ms-2"
                      style={{ fontSize: "0.72rem" }}
                    >
                      (Diubah:{" "}
                      {formatDateIndo(selectedUserForPass.lastPasswordChange)})
                    </span>
                  </div>
                  <div className="d-inline-flex align-items-center gap-1">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm py-0 px-2 d-inline-flex align-items-center gap-1"
                      onClick={() => setShowCurrentPassDetail((prev) => !prev)}
                    >
                      {showCurrentPassDetail ? (
                        <EyeOff size={13} />
                      ) : (
                        <Eye size={13} />
                      )}
                      <span>
                        {showCurrentPassDetail ? "Sembunyikan" : "Lihat"}
                      </span>
                    </button>
                    {selectedUserForPass.password && (
                      <button
                        type="button"
                        className={`btn btn-sm py-0 px-2 d-inline-flex align-items-center gap-1 ${
                          copiedUserId === selectedUserForPass.id
                            ? "btn-success"
                            : "btn-outline-primary"
                        }`}
                        onClick={() =>
                          handleCopyPassword(
                            selectedUserForPass.id,
                            selectedUserForPass.password,
                          )
                        }
                      >
                        {copiedUserId === selectedUserForPass.id ? (
                          <Check size={13} />
                        ) : (
                          <Copy size={13} />
                        )}
                        <span>
                          {copiedUserId === selectedUserForPass.id
                            ? "Tersalin"
                            : "Salin"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Wewenang Khusus Admin Bypass tanpa Password Lama */}
              <div className="alert alert-warning py-2 small mb-3">
                <div className="d-flex align-items-start gap-2">
                  <ShieldCheck
                    size={16}
                    className="text-danger flex-shrink-0 mt-0.5"
                  />
                  <div>
                    <strong>Wewenang Khusus Admin (Bypass):</strong>
                    <div>
                      Administrator berwenang mengganti password user ini secara
                      langsung <strong>tanpa memerlukan password lama</strong>.
                    </div>
                  </div>
                </div>
              </div>

              {passwordFeedback && (
                <div
                  className={`alert ${passwordFeedback.type === "success" ? "alert-success" : "alert-danger"} py-2 small mb-3`}
                >
                  {passwordFeedback.text}
                </div>
              )}

              <div className="mb-3">
                <label className="form-label small text-secondary fw-semibold">
                  Password Baru <span className="text-danger">*</span>
                </label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Masukkan password baru (min 6 karakter)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label small text-secondary fw-semibold">
                  Konfirmasi Password Baru{" "}
                  <span className="text-danger">*</span>
                </label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Ulangi password baru"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>

              {selectedUserForPass.role === "user" && (
                <div className="mb-2">
                  <label className="form-label small text-secondary fw-semibold">
                    Keterangan Perubahan / Alasan Reset:
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={resetReason}
                    onChange={(e) => setResetReason(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Contoh: Akun sudah tidak dipakai pihak perusahaan tersebut"
                  />
                </div>
              )}
            </div>

            <div className="card-footer bg-light border-top py-3 px-4 d-flex justify-content-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-warning btn-sm text-dark fw-bold px-3"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Password Baru"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================
  // HALAMAN BARU: TAMBAH USER BARU (ADMINISTRATOR / USER PERUSAHAAN)
  // ============================================================
  if (showAddUserModal) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div
          className="card border rounded-2 shadow-xs bg-white mx-auto"
          style={{ maxWidth: "850px" }}
        >
          <form onSubmit={handleSubmitAddUser}>
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                  onClick={() => setShowAddUserModal(false)}
                  disabled={isSubmitting}
                >
                  <ArrowLeft size={16} />
                  <span>Kembali</span>
                </button>
                <h5 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2 ms-2">
                  <span>Tambah Akun Pengguna Baru</span>
                </h5>
              </div>
            </div>

            <div className="card-body p-4">
              {addUserFeedback && (
                <div
                  className={`alert ${addUserFeedback.type === "success" ? "alert-success" : "alert-danger"} py-2 small mb-3`}
                >
                  {addUserFeedback.text}
                </div>
              )}

              <div className="row g-3">
                {/* Role Selection: Administrator vs User Perusahaan */}
                <div className="col-12">
                  <label className="form-label small text-secondary fw-bold mb-1">
                    Pilih Tipe Akun <span className="text-danger">*</span>
                  </label>
                  <div className="d-flex gap-3 p-2 bg-light border rounded">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="accountRole"
                        id="roleAdminRadio"
                        checked={formRole === "admin"}
                        onChange={() => setFormRole("admin")}
                        disabled={isSubmitting}
                      />
                      <label
                        className="form-check-label fw-semibold text-danger"
                        htmlFor="roleAdminRadio"
                      >
                        <ShieldCheck size={14} className="inline me-1" />
                        Akun Administrator
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="accountRole"
                        id="roleUserRadio"
                        checked={formRole === "user"}
                        onChange={() => setFormRole("user")}
                        disabled={isSubmitting}
                      />
                      <label
                        className="form-check-label fw-semibold text-primary"
                        htmlFor="roleUserRadio"
                      >
                        <Building2 size={14} className="inline me-1" />
                        Akun Perusahaan
                      </label>
                    </div>
                  </div>
                </div>

                {/* Username */}
                <div className="col-12 col-md-6">
                  <label className="form-label small text-secondary fw-semibold">
                    Username <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={
                      formRole === "admin"
                        ? "Contoh: admin2"
                        : "Contoh: perusahaanklien2"
                    }
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>

                {/* Nama Identitas Resmi */}
                <div className="col-12 col-md-6">
                  <label className="form-label small text-secondary fw-semibold">
                    Nama Identitas <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={
                      formRole === "admin"
                        ? "Nama Kru / Admin"
                        : "PT Nama Perusahaan Klien"
                    }
                    value={formNamaIdentitas}
                    onChange={(e) => setFormNamaIdentitas(e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                  <small className="text-muted" style={{ fontSize: "0.72rem" }}>
                    Nama ini otomatis terkunci dan tidak bisa diubah sendiri
                    oleh user.
                  </small>
                </div>

                {/* Divisi / Peran */}
                <div className="col-12 col-md-6">
                  <label className="form-label small text-secondary fw-semibold">
                    Divisi / Jabatan
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={
                      formRole === "admin"
                        ? "Video Editor / DOP"
                        : "Perusahaan Mitra"
                    }
                    value={formDivisi}
                    onChange={(e) => setFormDivisi(e.target.value)}
                    disabled={isSubmitting}
                  />
                </div>

                {/* Email & Nomor HP hanya untuk role User Perusahaan */}
                {formRole === "user" && (
                  <>
                    <div className="col-12 col-md-6">
                      <label className="form-label small text-secondary fw-semibold">
                        Alamat Email
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        placeholder="email@perusahaan.co.id (Opsional)"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small text-secondary fw-semibold">
                        Nomor Kontak / WhatsApp{" "}
                        <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="0812-xxxx-xxxx"
                        value={formNomorHP}
                        onChange={(e) => setFormNomorHP(e.target.value)}
                        disabled={isSubmitting}
                        required
                      />
                    </div>
                  </>
                )}

                {/* Password */}
                <div className="col-12 col-md-6">
                  <label className="form-label small text-secondary fw-semibold">
                    Password <span className="text-danger">*</span>
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Ketik password"
                    value={formInitialPassword}
                    onChange={(e) => setFormInitialPassword(e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="card-footer bg-light border-top py-3 px-4 d-flex justify-content-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary btn-sm fw-bold px-3 shadow-xs"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================
  // HALAMAN UTAMA: MANAJEMEN DATA USER
  // ============================================================
  return (
    <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
      <div className="card border rounded-2 shadow-xs bg-white">
        <div className="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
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
              <span>Manajemen Data</span>
            </h5>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm d-flex align-items-center gap-1.5 fw-semibold px-3 py-2 shadow-xs"
            onClick={() => setShowAddUserModal(true)}
          >
            <PlusCircle size={16} />
            <span>Tambah Akun Baru</span>
          </button>
        </div>

        <div className="card-body p-4">
          <div className="card bg-light border p-3 mb-4 rounded-3">
            <h6 className="fw-bold mb-1 text-dark d-flex align-items-center gap-2">
              <ShieldCheck size={18} className="text-danger" />
              Otoritas Manajemen Sersan.DW Media
            </h6>
            <p className="small text-muted mb-0">
              Admin dapat melakukan <strong>Ubah Password</strong> secara
              langsung (Bypass tanpa password lama, termasuk akun perusahaan
              yang belum 6 bulan jika sudah tidak digunakan pihak terkait),
              serta{" "}
              <strong>
                menambahkan atau menghapus akun administrator dan user
                perusahaan
              </strong>{" "}
              secara mandiri.
            </p>
          </div>

          {/* TABEL 1: AKUN ADMINISTRATOR */}
          <div className="mb-4">
            <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-2">
              <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-0">
                <ShieldCheck size={18} className="text-danger" />
                <span>
                  Daftar Administrator ({adminUsers.length} Akun)
                </span>
              </h6>
              <span className="badge bg-danger small">Admin</span>
            </div>

            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle mb-0">
                <thead className="text-center align-middle table-light fs-7 text-uppercase text-secondary">
                  <tr>
                    <th className="text-center" style={{ width: "150px" }}>
                      Username
                    </th>
                    <th>Nama Identitas</th>
                    <th>Divisi</th>
                    <th>Password</th>
                    <th>Tugas Aktif</th>
                    <th
                      className="text-center align-middle"
                      style={{ width: "200px" }}
                    >
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.map((adm) => {
                    const assignedCount = orders.filter(
                      (o) =>
                        o.dikerjakanOleh
                          .toLowerCase()
                          .includes(adm.namaIdentitas.toLowerCase()) ||
                        o.dikerjakanOleh
                          .toLowerCase()
                          .includes(adm.username.toLowerCase()),
                    ).length;
                    const isRevealed = !!revealedPasswordIds[adm.id];
                    const isCopied = copiedUserId === adm.id;

                    return (
                      <tr key={adm.id}>
                        <td className="text-center align-middle">
                          <span className="badge bg-danger-subtle text-danger border border-danger-subtle fw-bold">
                            {adm.username}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div
                              className="bg-danger-subtle text-danger rounded-circle d-flex align-items-center justify-content-center"
                              style={{ width: "30px", height: "30px" }}
                            >
                              <ShieldCheck size={15} />
                            </div>
                            <strong className="text-dark">
                              {adm.namaIdentitas}
                            </strong>
                          </div>
                        </td>
                        <td className="small text-secondary">{adm.divisi}</td>
                        <td>
                          <div className="d-flex align-items-center gap-1.5">
                            <code className="bg-light border rounded px-2 py-0.5 text-dark small fw-semibold">
                              {isRevealed
                                ? adm.password || "Belum tersimpan"
                                : "••••••••"}
                            </code>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm p-1 d-inline-flex align-items-center justify-content-center"
                              title={
                                isRevealed
                                  ? "Sembunyikan password"
                                  : "Lihat password"
                              }
                              onClick={() => toggleRevealPassword(adm.id)}
                            >
                              {isRevealed ? (
                                <EyeOff size={13} />
                              ) : (
                                <Eye size={13} />
                              )}
                            </button>
                            {adm.password && (
                              <button
                                type="button"
                                className={`btn btn-sm p-1 d-inline-flex align-items-center justify-content-center ${
                                  isCopied
                                    ? "btn-success"
                                    : "btn-outline-primary"
                                }`}
                                title={
                                  isCopied
                                    ? "Password tersalin"
                                    : "Salin password terakhir"
                                }
                                onClick={() =>
                                  handleCopyPassword(adm.id, adm.password)
                                }
                              >
                                {isCopied ? (
                                  <Check size={13} />
                                ) : (
                                  <Copy size={13} />
                                )}
                              </button>
                            )}
                          </div>
                          <div
                            className="text-muted mt-1"
                            style={{ fontSize: "0.68rem" }}
                          >
                            Diubah: {formatDateIndo(adm.lastPasswordChange)}
                          </div>
                        </td>
                        <td className="text-center">
                          <span className="badge bg-primary px-2.5 py-1">
                            {assignedCount} Order
                          </span>
                        </td>
                        <td className="text-end">
                          {confirmDeleteUserId === adm.id ? (
                            <div className="d-inline-flex align-items-center gap-1 flex-wrap justify-content-end">
                              <button
                                type="button"
                                className="btn btn-danger btn-sm py-1 px-2 fw-semibold"
                                onClick={async () => {
                                  await onDeleteUser(adm.id);
                                  setConfirmDeleteUserId(null);
                                }}
                              >
                                Ya, Hapus
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm py-1 px-2"
                                onClick={() => setConfirmDeleteUserId(null)}
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="d-inline-flex align-items-center gap-1 flex-wrap justify-content-end">
                              <button
                                type="button"
                                className="btn btn-warning btn-sm d-inline-flex align-items-center gap-1 text-dark fw-semibold"
                                onClick={() => {
                                  setSelectedUserForPass(adm);
                                  setShowCurrentPassDetail(false);
                                  setNewPassword("");
                                  setConfirmPassword("");
                                  setPasswordFeedback(null);
                                }}
                              >
                                <span>Ubah Password</span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                                title="Hapus akun Administrator"
                                onClick={() => setConfirmDeleteUserId(adm.id)}
                              >
                                <span>Hapus</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* TABEL 2: AKUN USER PERUSAHAAN */}
          <div>
            <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-2">
              <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-0">
                <Building2 size={18} className="text-primary" />
                <span>Daftar Perusahaan ({companyUsers.length} Akun)</span>
              </h6>
              <span className="badge bg-primary small">
              Perusahaan
              </span>
            </div>

            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle mb-0">
                <thead className="text-center align-middle table-light fs-7 text-uppercase text-secondary">
                  <tr>
                    <th className="text-center align-middle" style={{ width: "150px" }}>
                      Username
                    </th>
                    <th>Nama Identitas</th>
                    <th style={{ width: "140px" }}>Divisi / Ket</th>
                    <th style={{ width: "150px" }}>Email & Kontak</th>
                    <th style={{ width: "100px" }}>Password</th>
                    <th style={{ width: "100px" }}>Status Password</th>
                    <th
                      className="text-center align-middle"
                      style={{ width: "200px" }}
                    >
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {companyUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="text-center align-middle py-4 text-muted small"
                      >
                        Belum ada akun User Perusahaan terdaftar.
                      </td>
                    </tr>
                  ) : (
                    companyUsers.map((comp) => {
                      const lastChange = new Date(
                        comp.lastPasswordChange,
                      ).getTime();
                      const now = new Date().getTime();
                      const sixMonthsMs = 180 * 24 * 60 * 60 * 1000;
                      const elapsed = now - lastChange;
                      const isExpired = elapsed >= sixMonthsMs;
                      const isNearExpiry =
                        !isExpired && elapsed >= 150 * 24 * 60 * 60 * 1000;
                      const remainingDays = Math.max(
                        0,
                        Math.ceil(
                          (sixMonthsMs - elapsed) / (24 * 60 * 60 * 1000),
                        ),
                      );
                      const nextCycleIso = new Date(
                        lastChange + sixMonthsMs,
                      ).toISOString();
                      const isAutoExtend = comp.autoExtendPasswordCycle ?? true;
                      const isRevealed = !!revealedPasswordIds[comp.id];
                      const isCopied = copiedUserId === comp.id;

                      return (
                        <tr key={comp.id}>
                          <td className="text-center align-middle">
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle fw-bold">
                              {comp.username}
                            </span>
                          </td>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div
                                className="bg-primary-subtle text-primary rounded-circle d-flex align-items-center justify-content-center"
                                style={{ width: "30px", height: "30px" }}
                              >
                                <Building2 size={15} />
                              </div>
                              <strong className="text-dark">
                                {comp.namaIdentitas}
                              </strong>
                            </div>
                          </td>
                          <td className="small text-secondary">
                            {comp.divisi}
                          </td>
                          <td>
                            <div className="small text-dark">
                              {comp.email || "-"}
                            </div>
                            <div className="small text-muted">
                              {comp.nomorHP || "-"}
                            </div>
                          </td>
                          <td>
                            <div className="d-flex align-items-center gap-1.5">
                              <code className="bg-light border rounded px-2 py-0.5 text-dark small fw-semibold">
                                {isRevealed
                                  ? comp.password || "Belum tersimpan"
                                  : "••••••••"}
                              </code>
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm p-1 d-inline-flex align-items-center justify-content-center"
                                title={
                                  isRevealed
                                    ? "Sembunyikan password"
                                    : "Lihat password"
                                }
                                onClick={() => toggleRevealPassword(comp.id)}
                              >
                                {isRevealed ? (
                                  <EyeOff size={13} />
                                ) : (
                                  <Eye size={13} />
                                )}
                              </button>
                              {comp.password && (
                                <button
                                  type="button"
                                  className={`btn btn-sm p-1 d-inline-flex align-items-center justify-content-center ${
                                    isCopied
                                      ? "btn-success"
                                      : "btn-outline-primary"
                                  }`}
                                  title={
                                    isCopied
                                      ? "Password tersalin"
                                      : "Salin password terakhir"
                                  }
                                  onClick={() =>
                                    handleCopyPassword(comp.id, comp.password)
                                  }
                                >
                                  {isCopied ? (
                                    <Check size={13} />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="small text-muted mb-1">
                              Terakhir diubah:{" "}
                              {formatDateIndo(comp.lastPasswordChange)}
                              <br />
                              Jatuh tempo 6 bulan:{" "}
                              {formatDateIndo(nextCycleIso)}
                            </div>

                            {/* Notifikasi Peringatan */}
                            <div className="mb-2">
                              {isExpired ? (
                                <span
                                  className="badge bg-danger-subtle text-danger border border-danger-subtle d-inline-flex align-items-center gap-1"
                                  style={{ fontSize: "0.68rem" }}
                                >
                                  <AlertTriangle size={11} />
                                  Notifikasi Peringatan: Siklus 6 bulan berakhir
                                </span>
                              ) : isNearExpiry ? (
                                <span
                                  className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle d-inline-flex align-items-center gap-1"
                                  style={{ fontSize: "0.68rem" }}
                                >
                                  <AlertTriangle size={11} />
                                  Notifikasi Peringatan: Sisa {
                                    remainingDays
                                  }{" "}
                                  hari lagi
                                </span>
                              ) : (
                                <span
                                  className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1"
                                  style={{ fontSize: "0.68rem" }}
                                >
                                  <AlertCircle size={11} />
                                  Notifikasi Peringatan: Aktif dalam{" "}
                                  {remainingDays} hari
                                </span>
                              )}
                            </div>

                            {/* Perpanjangan Siklus Otomatis */}
                            <div className="p-2 bg-light border rounded">
                              <div className="form-check form-switch mb-0 d-flex align-items-center gap-2">
                                <input
                                  className="form-check-input mt-0"
                                  type="checkbox"
                                  role="switch"
                                  id={`autoCycle_${comp.id}`}
                                  checked={isAutoExtend}
                                  onChange={async () => {
                                    await onToggleAutoExtendCycle(comp.id);
                                  }}
                                  style={{ cursor: "pointer" }}
                                />
                                <label
                                  className="form-check-label small fw-semibold text-dark d-flex align-items-center gap-1"
                                  htmlFor={`autoCycle_${comp.id}`}
                                  style={{
                                    cursor: "pointer",
                                    fontSize: "0.73rem",
                                  }}
                                >
                                  <RefreshCw
                                    size={12}
                                    className={
                                      isAutoExtend
                                        ? "text-primary"
                                        : "text-muted"
                                    }
                                  />
                                  <span>Perpanjangan Siklus Otomatis</span>
                                  <span
                                    className={`badge ${isAutoExtend ? "bg-primary" : "bg-secondary"} ms-1`}
                                    style={{ fontSize: "0.62rem" }}
                                  >
                                    {isAutoExtend ? "Aktif" : "Nonaktif"}
                                  </span>
                                </label>
                              </div>
                            </div>
                          </td>
                          <td className="text-end">
                            {confirmDeleteUserId === comp.id ? (
                              <div className="d-inline-flex align-items-center gap-1 flex-wrap justify-content-end">
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm py-1 px-2 fw-semibold"
                                  onClick={async () => {
                                    await onDeleteUser(comp.id);
                                    setConfirmDeleteUserId(null);
                                  }}
                                >
                                  Ya, Hapus
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-secondary btn-sm py-1 px-2"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <div className="d-inline-flex align-items-center gap-1 flex-wrap justify-content-end">
                                <button
                                  type="button"
                                  className="btn btn-warning btn-sm d-inline-flex align-items-center gap-1 text-dark fw-semibold"
                                  onClick={() => {
                                    setSelectedUserForPass(comp);
                                    setShowCurrentPassDetail(false);
                                    setNewPassword("");
                                    setConfirmPassword("");
                                    setResetReason(
                                      "Akun sudah tidak dipakai pihak perusahaan tersebut",
                                    );
                                    setPasswordFeedback(null);
                                  }}
                                >
                                  <span>Ubah Password</span>
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                                  title="Hapus akun User Perusahaan"
                                  onClick={() =>
                                    setConfirmDeleteUserId(comp.id)
                                  }
                                >
                                  <span>Hapus</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};