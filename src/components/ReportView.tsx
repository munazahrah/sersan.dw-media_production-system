import React, { useState, useEffect } from 'react';
import { OrderGrafis, JadwalShooting, User } from '../types';
import { exportToCSV } from '../utils/helpers';
import { 
  FileSpreadsheet, 
  ShieldAlert, 
  Info, 
  ChevronDown, 
  ChevronUp, 
  Eye
} from 'lucide-react';

interface ReportViewProps {
  orders: OrderGrafis[];
  shootingList: JadwalShooting[];
  allUsers: User[];
  currentUser: User;
}

export const ReportView: React.FC<ReportViewProps> = ({
  orders,
  shootingList,
  allUsers,
  currentUser,
}) => {
  // Current date defaults (Month: 11, Year: 2026 as in screenshot)
  const now = new Date();
  const currentMonthNum = String(now.getMonth() + 1).padStart(2, '0');
  const currentYearNum = String(now.getFullYear());

  const isAdmin = currentUser.role === 'admin';

  // Section 1: Booking Grafis State
  const [grafisMonth, setGrafisMonth] = useState(currentMonthNum);
  const [grafisYear, setGrafisYear] = useState(currentYearNum);
  const [grafisEksekutor, setGrafisEksekutor] = useState(isAdmin ? 'all' : currentUser.namaIdentitas);
  const [grafisStatus, setGrafisStatus] = useState('all');
  const [showGrafisPreview, setShowGrafisPreview] = useState(false);

  // Section 2: Jadwal Shooting State
  const [shootingMonth, setShootingMonth] = useState(currentMonthNum);
  const [shootingYear, setShootingYear] = useState(currentYearNum);
  const [shootingUser, setShootingUser] = useState(isAdmin ? 'all' : currentUser.namaIdentitas);
  const [showShootingPreview, setShowShootingPreview] = useState(false);

  // Section 3: Log Book State
  const [logBookMonth, setLogBookMonth] = useState(currentMonthNum);
  const [logBookYear, setLogBookYear] = useState(currentYearNum);
  const [logBookEksekutor, setLogBookEksekutor] = useState(currentUser.namaIdentitas);
  const [showLogBookPreview, setShowLogBookPreview] = useState(false);

  // Sync filter defaults if active user changes
  useEffect(() => {
    if (!isAdmin) {
      setGrafisEksekutor(currentUser.namaIdentitas);
      setShootingUser(currentUser.namaIdentitas);
      setLogBookEksekutor(currentUser.namaIdentitas);
    } else {
      setGrafisEksekutor('all');
      setShootingUser('all');
      setLogBookEksekutor(currentUser.namaIdentitas);
    }
  }, [currentUser.id, currentUser.namaIdentitas, isAdmin]);

  // Access control rule:
  // - Admin: tidak dapat mengekspor akun Admin lainnya, tetapi dapat mengekspor akun sendiri & seluruh User Perusahaan.
  // - User: hanya dapat mengekspor data milik akun/perusahaannya sendiri.
  const companyUsers = allUsers.filter(u => u.role === 'user');
  const otherAdminUsers = allUsers.filter(u => u.role === 'admin' && u.id !== currentUser.id);

  // Safe identity matcher for a user account (prevents partial-substring cross-user leaks)
  const matchesUserIdentity = (fieldValue: string | undefined, user: User): boolean => {
    if (!fieldValue) return false;
    const val = fieldValue.trim().toLowerCase();
    if (!val) return false;

    const username = user.username.trim().toLowerCase();
    const fullName = user.namaIdentitas.trim().toLowerCase();
    const baseCompanyName = user.namaIdentitas.replace(/\s*\(.*?\)\s*$/, '').trim().toLowerCase();

    return (
      val === username ||
      val === fullName ||
      (baseCompanyName.length > 0 && val === baseCompanyName)
    );
  };

  // List of eksekutor allowed for current user
  const allowedEksekutorList = isAdmin
    ? [
        { label: `${currentUser.namaIdentitas} (Akun Anda)`, value: currentUser.namaIdentitas, isOwn: true },
        ...companyUsers.map(c => ({ label: `${c.namaIdentitas} (User Perusahaan)`, value: c.namaIdentitas, isOwn: false }))
      ]
    : [
        { label: `${currentUser.namaIdentitas} (Akun Anda)`, value: currentUser.namaIdentitas, isOwn: true }
      ];

  // Helper filter check for Admin vs User role:
  const isOrderAllowedForExport = (o: OrderGrafis) => {
    if (!isAdmin) {
      // Role User: strictly own company/account orders only
      return (
        matchesUserIdentity(o.namaPerusahaan, currentUser) ||
        matchesUserIdentity(o.dibuatOleh, currentUser)
      );
    }

    // Admin rule:
    // If specific eksekutor is selected:
    if (grafisEksekutor !== 'all') {
      const selectedUser = allUsers.find(u => u.namaIdentitas === grafisEksekutor);
      if (selectedUser) {
        return (
          matchesUserIdentity(o.dikerjakanOleh, selectedUser) ||
          matchesUserIdentity(o.namaPerusahaan, selectedUser) ||
          matchesUserIdentity(o.dibuatOleh, selectedUser)
        );
      }
      return (
        o.dikerjakanOleh.toLowerCase().includes(grafisEksekutor.toLowerCase()) ||
        o.namaPerusahaan.toLowerCase().includes(grafisEksekutor.toLowerCase())
      );
    }

    // If "- Semua Eksekutor -" is selected:
    // Admin can export orders assigned to THEMSELVES or orders from USER PERUSAHAAN,
    // but CANNOT export orders assigned to other admins!
    const isAssignedToOtherAdmin = otherAdminUsers.some(otherAdmin =>
      matchesUserIdentity(o.dikerjakanOleh, otherAdmin)
    );

    return !isAssignedToOtherAdmin;
  };

  // Helper date matching by Month & Year
  const matchMonthYear = (dateStr: string, m: string, y: string) => {
    if (!dateStr) return false;
    // Format YYYY-MM-DD
    const parts = dateStr.split('-');
    if (parts.length >= 2) {
      const year = parts[0];
      const month = String(parseInt(parts[1], 10)).padStart(2, '0');
      const targetMonth = String(parseInt(m, 10)).padStart(2, '0');
      return year === y && month === targetMonth;
    }
    return false;
  };

  // ==========================================================
  // 1. FILTERED DATA & EXPORT: LAPORAN BOOKING GRAFIS
  // ==========================================================
  const filteredGrafisOrders = orders.filter(o => {
    const dateMatch = matchMonthYear(o.deadline, grafisMonth, grafisYear) || matchMonthYear(o.createdAt, grafisMonth, grafisYear);
    const statusMatch = grafisStatus === 'all' || o.status === grafisStatus;
    const allowed = isOrderAllowedForExport(o);
    return dateMatch && statusMatch && allowed;
  });

  const handleExportGrafis = () => {
    const headers = [
      'No Order', 
      'Kategori', 
      'Produk', 
      'Judul Order', 
      'Perusahaan Pemesan', 
      'Dikerjakan Oleh', 
      'Deadline', 
      'Status'
    ];
    const rows = filteredGrafisOrders.map(o => [
      o.nomorOrder,
      o.kategori,
      o.produk,
      o.judul,
      o.namaPerusahaan,
      o.dikerjakanOleh || 'Belum Ditugaskan',
      o.deadline,
      o.status
    ]);

    exportToCSV(`Export_Laporan_Booking_Grafis_Bulan_${grafisMonth}_${grafisYear}`, headers, rows);
  };

  // ==========================================================
  // 2. FILTERED DATA & EXPORT: JADWAL SHOOTING
  // ==========================================================
  const filteredShootingList = shootingList.filter(s => {
    const dateMatch = matchMonthYear(s.tanggal, shootingMonth, shootingYear);
    
    // Check permission: Admin cannot export other admins' exclusive shooting unless it's their own or user perusahaan
    if (isAdmin) {
      if (shootingUser !== 'all') {
        const selectedUser = allUsers.find(u => u.namaIdentitas === shootingUser);
        if (selectedUser) {
          return dateMatch && (
            matchesUserIdentity(s.dibuatOleh, selectedUser) ||
            matchesUserIdentity(s.picTeam, selectedUser)
          );
        }
        return dateMatch && (
          s.dibuatOleh.toLowerCase().includes(shootingUser.toLowerCase()) ||
          (s.picTeam && s.picTeam.toLowerCase().includes(shootingUser.toLowerCase()))
        );
      }
      // If all users selected, exclude shooting made by other admins
      const isByOtherAdmin = otherAdminUsers.some(otherAdmin =>
        matchesUserIdentity(s.dibuatOleh, otherAdmin)
      );
      return dateMatch && !isByOtherAdmin;
    } else {
      // Role User: strictly own shooting schedules only
      return dateMatch && matchesUserIdentity(s.dibuatOleh, currentUser);
    }
  });

  const handleExportShooting = () => {
    const headers = [
      'Judul Shooting', 
      'Tanggal Pelaksanaan', 
      'Waktu WIB', 
      'Waktu WITA', 
      'Lokasi', 
      'PIC Tim', 
      'Dibuat Oleh', 
      'Status'
    ];
    const rows = filteredShootingList.map(s => [
      s.judul,
      s.tanggal,
      s.waktuWIB,
      s.waktuWITA,
      s.lokasi || '-',
      s.picTeam || '-',
      s.dibuatOleh,
      s.status
    ]);

    exportToCSV(`Export_Laporan_Jadwal_Shooting_Bulan_${shootingMonth}_${shootingYear}`, headers, rows);
  };

  // ==========================================================
  // 3. FILTERED DATA & EXPORT: LOG BOOK
  // ==========================================================
  // Target person for log book:
  // - Admin: currentUser or any company user (never other admins)
  // - User: strictly currentUser only
  const targetLogBookUser = isAdmin
    ? (allowedEksekutorList.some(ek => ek.value === logBookEksekutor) ? logBookEksekutor : currentUser.namaIdentitas)
    : currentUser.namaIdentitas;

  const targetLogBookUserObj = allUsers.find(u => u.namaIdentitas === targetLogBookUser) || currentUser;

  const filteredLogBookOrders = orders.filter(o => {
    const dateMatch = matchMonthYear(o.deadline, logBookMonth, logBookYear) || matchMonthYear(o.createdAt, logBookMonth, logBookYear);
    if (!isAdmin) {
      const ownOrderMatch =
        matchesUserIdentity(o.namaPerusahaan, currentUser) ||
        matchesUserIdentity(o.dibuatOleh, currentUser);
      return dateMatch && ownOrderMatch;
    }

    const assignedMatch =
      matchesUserIdentity(o.dikerjakanOleh, targetLogBookUserObj) ||
      matchesUserIdentity(o.namaPerusahaan, targetLogBookUserObj) ||
      matchesUserIdentity(o.dibuatOleh, targetLogBookUserObj);
    return dateMatch && assignedMatch;
  });

  const handleExportLogBook = () => {
    const headers = [
      'Bulan / Tahun',
      'Eksekutor / User',
      'No Order',
      'Judul Tugas',
      'Produk',
      'Deadline',
      'Status'
    ];
    const rows = filteredLogBookOrders.map(o => [
      `${logBookMonth}/${logBookYear}`,
      targetLogBookUser,
      o.nomorOrder,
      o.judul,
      o.produk,
      o.deadline,
      o.status
    ]);

    exportToCSV(`Export_Log_Book_${targetLogBookUser.replace(/\s+/g, '_')}_Bulan_${logBookMonth}_${logBookYear}`, headers, rows);
  };

  const months = [
    { num: '01', name: 'Januari' },
    { num: '02', name: 'Februari' },
    { num: '03', name: 'Maret' },
    { num: '04', name: 'April' },
    { num: '05', name: 'Mei' },
    { num: '06', name: 'Juni' },
    { num: '07', name: 'Juli' },
    { num: '08', name: 'Agustus' },
    { num: '09', name: 'September' },
    { num: '10', name: 'Oktober' },
    { num: '11', name: 'November' },
    { num: '12', name: 'Desember' },
  ];

  const systemYear = new Date().getFullYear();
  const startYear = 2026;
  const endYear = Math.max(2032, systemYear + 5);
  const years = Array.from(
    { length: endYear - startYear + 1 },
    (_, i) => startYear + i,
  );

  return (
    <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
      {/* Access Rule Notification Banner */}
      <div className={`alert ${isAdmin ? 'alert-light' : 'alert-warning'} border py-2.5 px-3 mb-4 d-flex align-items-center gap-2 rounded-2`}>
        <div className="d-flex align-items-center gap-2 small">
          {isAdmin ? (
            <>
              <Info size={16} className="text-primary flex-shrink-0" />
              <span>
                <strong>Aturan Hak Akses Export:</strong><br />
                Akun Admin ({currentUser.namaIdentitas}) <strong>tidak dapat mengekspor akun Admin lainnya</strong>, namun Anda <strong>dapat melakukan export pada akun Anda sendiri dan seluruh akun Perusahaan</strong>.
              </span>
            </>
          ) : (
            <>
              <ShieldAlert size={16} className="text-danger flex-shrink-0" />
              <span>
                <strong>Aturan Hak Akses Export:</strong><br /> 
                Akun Perusahaan ({currentUser.namaIdentitas}) <strong>hanya dapat mengekspor data milik akun Anda sendiri</strong>, dan tidak dapat mengekspor data milik Perusahaan lainnya.
              </span>
            </>
          )}
        </div>
      </div>

      <div className="card border shadow-xs rounded-2 p-0 bg-white">
        {/* ============================================================ */}
        {/* SECTION 1: EXPORT LAPORAN BOOKING GRAFIS                     */}
        {/* ============================================================ */}
        <div className="p-4 border-bottom">
          <h5 className="fw-bold text-dark mb-1">Export Laporan Booking Grafis</h5>
          <p className="text-muted small mb-3">
            {isAdmin
              ? 'Download laporan berdasarkan bulan, eksekutor, dan status'
              : 'Download laporan order grafis milik akun Anda berdasarkan bulan dan status'}
          </p>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {/* Bulan Dropdown */}
            <select
              className="form-select form-select-sm"
              style={{ width: '75px' }}
              value={grafisMonth}
              onChange={(e) => setGrafisMonth(e.target.value)}
            >
              {months.map(m => (
                <option key={m.num} value={m.num}>{parseInt(m.num, 10)}</option>
              ))}
            </select>

            {/* Tahun Dropdown */}
            <select
              className="form-select form-select-sm"
              style={{ width: '95px' }}
              value={grafisYear}
              onChange={(e) => setGrafisYear(e.target.value)}
            >
              {years.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            {/* Eksekutor / Pemilik Akun Dropdown */}
            <select
              className="form-select form-select-sm"
              style={{ minWidth: '200px' }}
              value={isAdmin ? grafisEksekutor : currentUser.namaIdentitas}
              onChange={(e) => setGrafisEksekutor(e.target.value)}
              disabled={!isAdmin}
              title={!isAdmin ? 'Hak akses user dibatasi hanya untuk akun Anda sendiri' : undefined}
            >
              {isAdmin && <option value="all">- Semua Eksekutor -</option>}
              {allowedEksekutorList.map((ek, idx) => (
                <option key={idx} value={ek.value}>{ek.label}</option>
              ))}
            </select>

            {/* Status Dropdown */}
            <select
              className="form-select form-select-sm"
              style={{ minWidth: '160px' }}
              value={grafisStatus}
              onChange={(e) => setGrafisStatus(e.target.value)}
            >
              <option value="all">- Semua Status -</option>
              <option value="Order">Order / New</option>
              <option value="Dikerjakan">Dikerjakan</option>
              <option value="Revisi">Revisi</option>
              <option value="Selesai">Selesai</option>
              <option value="Belum upload">Belum upload</option>
            </select>

            {/* Tombol Excel*/}
            <button
              type="button"
              className="btn btn-success btn-sm d-flex align-items-center gap-1.5 fw-bold px-3 py-1.5 shadow-xs"
              style={{ backgroundColor: '#107c41', borderColor: '#107c41' }}
              onClick={handleExportGrafis}
            >
              <FileSpreadsheet size={16} />
              <span>Excel</span>
            </button>

            {/* Tombol Preview Data */}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 py-1.5 px-2 ms-auto"
              onClick={() => setShowGrafisPreview(!showGrafisPreview)}
            >
              <Eye size={14} />
              <span className="small">{showGrafisPreview ? 'Sembunyikan' : 'Preview'} ({filteredGrafisOrders.length})</span>
              {showGrafisPreview ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Optional Table Preview */}
          {showGrafisPreview && (
            <div className="mt-3 table-responsive border rounded-2">
              <table className="table table-sm table-bordered table-hover mb-0 align-middle">
                <thead className="text-center align-middle table-light fs-7">
                  <tr>
                    <th>No Order</th>
                    <th>Produk</th>
                    <th>Judul</th>
                    <th>Perusahaan</th>
                    <th>Dikerjakan Oleh</th>
                    <th>Deadline</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGrafisOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-3 text-muted small">
                        Tidak ada data yang cocok dengan kriteria filter bulan {grafisMonth}/{grafisYear}.
                      </td>
                    </tr>
                  ) : (
                    filteredGrafisOrders.map(o => (
                      <tr key={o.id}>
                        <td className="small fw-bold">{o.nomorOrder}</td>
                        <td className="small text-uppercase">{o.kategori} - {o.produk}</td>
                        <td className="small fw-semibold">{o.judul}</td>
                        <td className="small">{o.namaPerusahaan}</td>
                        <td className="small">{o.dikerjakanOleh || '(Belum Ada)'}</td>
                        <td className="small text-danger fw-semibold">{o.deadline}</td>
                        <td className="small"><span className="badge bg-light text-dark border">{o.status}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* SECTION 2: EXPORT LAPORAN BOOKING GRAFIS - JADWAL SHOOTING   */}
        {/* ============================================================ */}
        <div className="p-4 border-bottom">
          <h5 className="fw-bold text-dark mb-1">Export Laporan Booking Grafis - Jadwal Shooting</h5>
          <p className="text-muted small mb-3">
            {isAdmin
              ? 'Download laporan berdasarkan bulan dan user'
              : 'Download laporan jadwal shooting milik akun Anda berdasarkan bulan'}
          </p>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {/* Bulan Dropdown */}
            <select
              className="form-select form-select-sm"
              style={{ width: '75px' }}
              value={shootingMonth}
              onChange={(e) => setShootingMonth(e.target.value)}
            >
              {months.map(m => (
                <option key={m.num} value={m.num}>{parseInt(m.num, 10)}</option>
              ))}
            </select>

            {/* Tahun Dropdown */}
            <select
              className="form-select form-select-sm"
              style={{ width: '95px' }}
              value={shootingYear}
              onChange={(e) => setShootingYear(e.target.value)}
            >
              {years.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            {/* User Dropdown (Admin: akun sendiri & user perusahaan; User: terkunci ke akun sendiri) */}
            <select
              className="form-select form-select-sm"
              style={{ minWidth: '200px' }}
              value={isAdmin ? shootingUser : currentUser.namaIdentitas}
              onChange={(e) => setShootingUser(e.target.value)}
              disabled={!isAdmin}
              title={!isAdmin ? 'Hak akses user dibatasi hanya untuk akun Anda sendiri' : undefined}
            >
              {isAdmin && <option value="all">- Semua User -</option>}
              {allowedEksekutorList.map((u, idx) => (
                <option key={idx} value={u.value}>{u.label}</option>
              ))}
            </select>

            {/* Tombol Excel*/}
            <button
              type="button"
              className="btn btn-success btn-sm d-flex align-items-center gap-1.5 fw-bold px-3 py-1.5 shadow-xs"
              style={{ backgroundColor: '#107c41', borderColor: '#107c41' }}
              onClick={handleExportShooting}
            >
              <FileSpreadsheet size={16} />
              <span>Excel</span>
            </button>

            {/* Tombol Preview Data */}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 py-1.5 px-2 ms-auto"
              onClick={() => setShowShootingPreview(!showShootingPreview)}
            >
              <Eye size={14} />
              <span className="small">{showShootingPreview ? 'Sembunyikan' : 'Preview'} ({filteredShootingList.length})</span>
              {showShootingPreview ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Optional Table Preview */}
          {showShootingPreview && (
            <div className="mt-3 table-responsive border rounded-2">
              <table className="table table-sm table-bordered table-hover mb-0 align-middle">
                <thead className="text-center align-middle table-light fs-7">
                  <tr>
                    <th>Judul Shooting</th>
                    <th>Tanggal</th>
                    <th>Waktu (WIB / WITA)</th>
                    <th>Lokasi</th>
                    <th>Dibuat Oleh</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredShootingList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-3 text-muted small">
                        Tidak ada agenda shooting untuk kriteria bulan {shootingMonth}/{shootingYear}.
                      </td>
                    </tr>
                  ) : (
                    filteredShootingList.map(s => (
                      <tr key={s.id}>
                        <td className="small fw-semibold">{s.judul}</td>
                        <td className="small">{s.tanggal}</td>
                        <td className="small">{s.waktuWIB} WIB / {s.waktuWITA} WITA</td>
                        <td className="small">{s.lokasi || '-'}</td>
                        <td className="small">{s.dibuatOleh}</td>
                        <td className="small"><span className="badge bg-light text-dark border">{s.status}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* SECTION 3: EXPORT LOG BOOK                                   */}
        {/* ============================================================ */}
        <div className="p-4">
          <h5 className="fw-bold text-dark mb-1">Export Log Book</h5>
          <p className="text-muted small mb-3">Download log book per bulan</p>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {/* Bulan Dropdown */}
            <select
              className="form-select form-select-sm"
              style={{ width: '75px' }}
              value={logBookMonth}
              onChange={(e) => setLogBookMonth(e.target.value)}
            >
              {months.map(m => (
                <option key={m.num} value={m.num}>{parseInt(m.num, 10)}</option>
              ))}
            </select>

            {/* Tahun Dropdown */}
            <select
              className="form-select form-select-sm"
              style={{ width: '95px' }}
              value={logBookYear}
              onChange={(e) => setLogBookYear(e.target.value)}
            >
              {years.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            {/* Eksekutor Dropdown (Admin: akun sendiri & user perusahaan; User: terkunci ke akun sendiri) */}
            <select
              className="form-select form-select-sm"
              style={{ minWidth: '200px' }}
              value={targetLogBookUser}
              onChange={(e) => setLogBookEksekutor(e.target.value)}
              disabled={!isAdmin}
              title={!isAdmin ? 'Hak akses user dibatasi hanya untuk akun Anda sendiri' : undefined}
            >
              {allowedEksekutorList.map((ek, idx) => (
                <option key={idx} value={ek.value}>{ek.label}</option>
              ))}
            </select>

            {/* Tombol Excel */}
            <button
              type="button"
              className="btn btn-success btn-sm d-flex align-items-center gap-1.5 fw-bold px-3 py-1.5 shadow-xs"
              style={{ backgroundColor: '#107c41', borderColor: '#107c41' }}
              onClick={handleExportLogBook}
            >
              <FileSpreadsheet size={16} />
              <span>Excel</span>
            </button>

            {/* Tombol Preview Data */}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 py-1.5 px-2 ms-auto"
              onClick={() => setShowLogBookPreview(!showLogBookPreview)}
            >
              <Eye size={14} />
              <span className="small">{showLogBookPreview ? 'Sembunyikan' : 'Preview'} ({filteredLogBookOrders.length})</span>
              {showLogBookPreview ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Optional Table Preview */}
          {showLogBookPreview && (
            <div className="mt-3 table-responsive border rounded-2">
              <table className="table table-sm table-bordered table-hover mb-0 align-middle">
                <thead className="text-center align-middle table-light fs-7">
                  <tr>
                    <th>Bulan/Tahun</th>
                    <th>Eksekutor / User</th>
                    <th>No Order</th>
                    <th>Judul Tugas</th>
                    <th>Produk</th>
                    <th>Deadline</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogBookOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-3 text-muted small">
                        Tidak ada log book tugas untuk eksekutor {targetLogBookUser} pada bulan {logBookMonth}/{logBookYear}.
                      </td>
                    </tr>
                  ) : (
                    filteredLogBookOrders.map(o => (
                      <tr key={o.id}>
                        <td className="small">{logBookMonth}/{logBookYear}</td>
                        <td className="small fw-bold text-primary">{targetLogBookUser}</td>
                        <td className="small fw-semibold">{o.nomorOrder}</td>
                        <td className="small">{o.judul}</td>
                        <td className="small text-uppercase">{o.produk}</td>
                        <td className="small text-danger fw-semibold">{o.deadline}</td>
                        <td className="small"><span className="badge bg-light text-dark border">{o.status}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
