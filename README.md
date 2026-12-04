# SERSAN.DW MEDIA — Production Management System

Sistem manajemen produksi kreatif berbasis web yang dirancang untuk mengelola alur kerja agensi media secara terintegrasi. Mulai dari pemesanan desain & video oleh klien, penjadwalan *shooting* lintas zona waktu, penugasan tim kreatif, proses *review* & revisi hasil akhir, hingga pelaporan produksi.

> **Catatan Portofolio:** Repositori ini menampilkan kode sumber **Frontend (React + TypeScript)** sebagai bagian dari portofolio pengembangan perangkat lunak. Untuk menjaga keamanan infrastruktur dan kerahasiaan data perusahaan maupun klien, kode sumber **Backend (PHP Native, skema database MySQL, serta konfigurasi `.env`)** disimpan secara privat.

---

## Fitur Utama

### 1. Manajemen Order Grafis & Jadwal Shooting (`ProduksiView`)
* **Order Grafis:** Mendukung kategori *Reguler* dan *Non-reguler* untuk produk *Feed Video*, *Reels*, *Feed Corousel*, dan *Desain Promo*.
* **Pelacakan Status Real-Time:** Alur status terstruktur (`Order` → `Dikerjakan` → `Revisi` → `Belum upload` → `Selesai`) dengan pembaruan status otomatis saat PIC ditugaskan atau saat revisi diajukan.
* **Integrasi Tautan Video Klien:** Penyimpanan dan validasi URL materi video mentah maupun hasil produksi dari layanan penyimpanan eksternal.
* **Jadwal Shooting Lintas Zona Waktu:** Konversi otomatis jadwal waktu **WIB** ke **WITA**, dilengkapi fitur penanda selesai serta penjadwalan ulang (*reschedule*) apabila kegiatan ditunda.

### 2. Kalender & Daftar Agenda (`CalendarView`)
* **Tampilan Kalender Bulanan & List Agenda:** Visualisasi tenggat waktu (*deadline*) order dan jadwal *shooting* dalam grid bulanan maupun daftar kronologis.
* **Filter & Detail Cepat:** Penyaringan berdasarkan tipe agenda (*Semua Agenda*, *Order Grafis*, *Jadwal Shooting*) serta modal detail informasi kegiatan.
* **Responsif Mobile:** Tata letak grid kalender dan kartu agenda yang dioptimalkan untuk layar ponsel maupun desktop.

### 3. Showcase & Alur Persetujuan Revisi (`ShowcaseView`)
* **Galeri Hasil Produksi:** Publikasi hasil akhir desain grafis dan video lintas platform (*Google Drive*, *Canva*, *Capcut*, *YouTube*, *Instagram*, *TikTok*, *Facebook*).
* **Siklus Revisi Terintegrasi:** Klien dapat mengirimkan catatan revisi langsung pada item *showcase* (yang otomatis mengubah status order menjadi *Revisi*), menyetujui hasil akhir (*Approve*), hingga konfirmasi unggahan final oleh Administrator.

### 4. Laporan Produksi & Recycle Bin (`ReportView` & `RecycleView`)
* **Laporan Siap Cetak:** Rekapitulasi data order dan jadwal *shooting* dengan dukungan tata letak cetak (`@media print`).
* **Soft-Delete & Pemulihan Data:** Data order, jadwal *shooting*, dan *showcase* yang dihapus dipindahkan ke *Recycle Bin* terlebih dahulu sehingga Administrator dapat memulihkan (*restore*) atau menghapusnya secara permanen.

### 5. Manajemen Pengguna & Keamanan Sesi
* **Role-Based Access Control (RBAC):** Pemisahan hak akses antara **Administrator** (tim operasional/kreatif) dan **User Perusahaan** (klien).
* **Kebijakan Siklus Password 6 Bulan:** Pemantauan masa berlaku password akun perusahaan dengan fitur perpanjangan siklus otomatis maupun *reset* langsung oleh Administrator.
* **Proteksi Keamanan:**
  * Otomatis *logout* setelah **15 menit** tanpa aktivitas (*idle timeout*) dengan sinkronisasi lintas tab dan mekanisme *session keep-alive ping* setiap 5 menit.
  * Validasi token **CSRF** pada setiap permintaan mutasi data (`POST` / `DELETE`).
  * Integrasi REST API dengan enkripsi **AES-256-GCM**, hashing **Bcrypt**, *rate limiting* percobaan login, serta pencatatan **Log Aktivitas** sistem.

---

## Arsitektur & Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite |
| **Styling & UI** | Bootstrap 5, Tailwind CSS, Lucide React Icons |
| **Backend API** *(Privat)* | PHP 8+ (Strict Types, PDO), RESTful Action Router |
| **Database** *(Privat)* | MySQL / MariaDB (`utf8mb4`) |
| **Keamanan** *(Privat)* | PHP Session Hardening, CSRF Token, AES-256-GCM, Bcrypt |

---

## Struktur Direktori Frontend

```text
src/
├── asset/                  # Aset visual antarmuka aplikasi
├── components/             # Komponen halaman & modal UI
│   ├── CalendarView.tsx    # Kalender bulanan & daftar agenda responsif
│   ├── DataUserModal.tsx   # Manajemen akun Admin & User Perusahaan
│   ├── HistoriModal.tsx    # Riwayat log aktivitas sistem
│   ├── LoginView.tsx       # Halaman autentikasi pengguna
│   ├── Navbar.tsx          # Navigasi utama responsif
│   ├── ProduksiView.tsx    # Manajemen Order Grafis & Jadwal Shooting
│   ├── ProfileModal.tsx    # Pengaturan profil & ganti password pengguna
│   ├── RecycleView.tsx     # Pengelolaan data terhapus (Restore / Permanent Delete)
│   ├── ReportView.tsx      # Laporan produksi & mode cetak
│   └── ShowcaseView.tsx    # Galeri hasil akhir & alur revisi klien
├── data/
│   └── storage.ts          # Service layer komunikasi REST API, CSRF & manajemen sesi
├── utils/
│   └── helpers.ts          # Fungsi utilitas format tanggal & badge status
├── App.tsx                 # Root komponen, state global & pemantau idle timeout
├── index.css               # Kustomisasi gaya status, grid kalender & aturan cetak
├── main.tsx                # Entry point aplikasi React
└── types.ts                # Definisi tipe data TypeScript
