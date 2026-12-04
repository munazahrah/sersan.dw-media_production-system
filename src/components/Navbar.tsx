import React, { useState } from 'react';
import { User } from '../types';
import { 
  Clapperboard, 
  CalendarDays, 
  Images,
  FileSpreadsheet, 
  Trash2, 
  User as UserIcon, 
  History, 
  Users, 
  LogOut, 
  ChevronDown
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'produksi' | 'agenda' | 'showcase' | 'report' | 'recycle';
  setActiveTab: (tab: 'produksi' | 'agenda' | 'showcase' | 'report' | 'recycle') => void;
  currentUser: User;
  onOpenProfile: () => void;
  onOpenHistori: () => void;
  onOpenDataUser: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onOpenProfile,
  onOpenHistori,
  onOpenDataUser,
  onLogout,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="sticky-top bg-white shadow-xs">
      {/* 1. NAVBAR BRAND SENDIRI DI PALING ATAS (POJOK KIRI) */}
      <div className="border-bottom py-2 px-3 px-lg-4 bg-white">
        <div className="container-fluid p-0 d-flex align-items-center justify-content-between">
          <div 
            className="d-flex align-items-center text-dark text-decoration-none"
            onClick={() => setActiveTab('produksi')}
            style={{ cursor: 'pointer' }}
            title="SERSAN.DW MEDIA - Beranda"
          >
            <span className="fw-bold fs-5 text-dark">SERSAN.DW MEDIA</span>
          </div>
        </div>
      </div>

      {/* 2. NAVBAR MENU DAN NAVBAR PROFILE */}
      <nav className="navbar navbar-expand navbar-light bg-white border-bottom py-1 px-2 px-sm-3 px-lg-4">
        <div className="container-fluid p-0 d-flex align-items-center justify-content-between gap-2 flex-nowrap">
          {/* KIRI: MENU UTAMA (Produksi, Deadline / Agenda, Showcase, Report, Recycle) */}
          <ul
            className="navbar-nav d-flex flex-row flex-nowrap gap-1 gap-md-2 align-items-center m-0 overflow-x-auto flex-grow-1"
            style={{ minWidth: 0, scrollbarWidth: 'none' }}
          >
            {/* 1. Produksi */}
            <li className="nav-item flex-shrink-0">
              <button
                type="button"
                className={`nav-link px-2 px-md-2.5 py-1.5 rounded d-flex align-items-center gap-1.5 border-0 text-nowrap ${
                  activeTab === 'produksi' ? 'fw-bold text-primary active bg-light' : 'text-dark'
                }`}
                onClick={() => setActiveTab('produksi')}
              >
                <Clapperboard size={16} className="flex-shrink-0" />
                <span>Produksi</span>
              </button>
            </li>

            {/* 2. Deadline / Agenda */}
            <li className="nav-item flex-shrink-0">
              <button
                type="button"
                className={`nav-link px-2 px-md-2.5 py-1.5 rounded d-flex align-items-center gap-1.5 border-0 text-nowrap ${
                  activeTab === 'agenda' ? 'fw-bold text-primary active bg-light' : 'text-dark'
                }`}
                onClick={() => setActiveTab('agenda')}
              >
                <CalendarDays size={16} className="flex-shrink-0" />
                <span>Deadline / Agenda</span>
              </button>
            </li>

            {/* 3. Showcase */}
            <li className="nav-item flex-shrink-0">
              <button
                type="button"
                className={`nav-link px-2 px-md-2.5 py-1.5 rounded d-flex align-items-center gap-1.5 border-0 text-nowrap ${
                  activeTab === 'showcase' ? 'fw-bold text-primary active bg-light' : 'text-dark'
                }`}
                onClick={() => setActiveTab('showcase')}
              >
                <Images size={16} className="flex-shrink-0" />
                <span>Showcase</span>
              </button>
            </li>

            {/* 4. Report */}
            <li className="nav-item flex-shrink-0">
              <button
                type="button"
                className={`nav-link px-2 px-md-2.5 py-1.5 rounded d-flex align-items-center gap-1.5 border-0 text-nowrap ${
                  activeTab === 'report' ? 'fw-bold text-primary active bg-light' : 'text-dark'
                }`}
                onClick={() => setActiveTab('report')}
              >
                <FileSpreadsheet size={16} className="flex-shrink-0" />
                <span>Report</span>
              </button>
            </li>

            {/* 5. Recycle */}
            <li className="nav-item flex-shrink-0">
              <button
                type="button"
                className={`nav-link px-2 px-md-2.5 py-1.5 rounded d-flex align-items-center gap-1.5 border-0 text-nowrap ${
                  activeTab === 'recycle' ? 'fw-bold text-primary active bg-light' : 'text-dark'
                }`}
                onClick={() => setActiveTab('recycle')}
              >
                <Trash2 size={16} className="flex-shrink-0" />
                <span>Recycle</span>
              </button>
            </li>
          </ul>

          {/* KANAN: NAVBAR PROFILE */}
          <div className="d-flex align-items-center flex-shrink-0 ps-1 ps-sm-2">
            {/* NAVBAR PROFILE (Icon User + username + chevron) */}
            <div className="position-relative">
              <button
                className="btn btn-link text-decoration-none text-dark d-flex align-items-center gap-1 gap-sm-1.5 py-1 px-1.5 rounded border-0 text-nowrap"
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-expanded={profileOpen}
                aria-haspopup="true"
              >
                <UserIcon size={18} className="text-secondary flex-shrink-0" />
                <span className="small fw-semibold text-truncate max-w-[95px] sm:max-w-[180px] md:max-w-none">
                  {currentUser.username}
                </span>
                <ChevronDown size={14} className="text-secondary flex-shrink-0" />
              </button>

              {/* Dropdown Menu Profile */}
              {profileOpen && (
                <>
                  <div
                    className="position-fixed top-0 start-0 w-100 h-100"
                    style={{ zIndex: 1050 }}
                    onClick={() => setProfileOpen(false)}
                  />
                  <ul
                    className="dropdown-menu dropdown-menu-end shadow-sm py-2 border mt-1 show position-absolute end-0"
                    style={{
                      minWidth: '220px',
                      maxWidth: 'calc(100vw - 1.5rem)',
                      top: '100%',
                      zIndex: 1051,
                    }}
                  >
                    <li className="px-3 py-2 border-bottom bg-light">
                      <div className="fw-bold text-dark text-truncate">{currentUser.namaIdentitas}</div>
                      {currentUser.role !== 'admin' ? (
                        <div className="small text-muted text-truncate">{currentUser.email}</div>
                      ) : (
                        <div className="small text-muted text-truncate">{currentUser.divisi}</div>
                      )}
                    </li>

                    {/* Menu Profil Saya */}
                    <li>
                      <button
                        className="dropdown-item py-2 d-flex align-items-center gap-2"
                        onClick={() => {
                          onOpenProfile();
                          setProfileOpen(false);
                        }}
                      >
                        <UserIcon size={16} className="flex-shrink-0" />
                        <span>Profil Saya</span>
                      </button>
                    </li>

                    {/* Menu "Histori" for both roles */}
                    <li>
                      <button
                        className="dropdown-item py-2 d-flex align-items-center gap-2"
                        onClick={() => {
                          onOpenHistori();
                          setProfileOpen(false);
                        }}
                      >
                        <History size={16} className="flex-shrink-0" />
                        <span>Histori</span>
                      </button>
                    </li>

                    {/* Menu "data user" for ROLE ADMIN ONLY */}
                    {currentUser.role === 'admin' && (
                      <li>
                        <button
                          className="dropdown-item py-2 d-flex align-items-center gap-2"
                          onClick={() => {
                            onOpenDataUser();
                            setProfileOpen(false);
                          }}
                        >
                          <Users size={16} className="flex-shrink-0" />
                          <span>Data User</span>
                        </button>
                      </li>
                    )}

                    <li><hr className="dropdown-divider my-1" /></li>

                    {/* Menu Logout */}
                    <li>
                      <button
                        className="dropdown-item py-2 d-flex align-items-center gap-2 text-danger"
                        onClick={() => {
                          setProfileOpen(false);
                          onLogout();
                        }}
                      >
                        <LogOut size={16} className="flex-shrink-0" />
                        <span>Logout</span>
                      </button>
                    </li>
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};