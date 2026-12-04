/**
- SERSAN.DW MEDIA - Types & Interface Definitions
 */

export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  username: string;
  password?: string;
  namaIdentitas: string; // Identitas resmi yang tidak dapat diubah
  role: UserRole;
  divisi: string;
  email?: string;
  lastPasswordChange: string; // ISO date string for 6-month password policy
  autoExtendPasswordCycle?: boolean; // Perpanjangan siklus 6 bulan otomatis
  avatar?: string;
  nomorHP?: string;
}

export type OrderCategory = 'reguler' | 'non-reguler';

export type OrderProduct = 
  | 'feed video' 
  | 'reels' 
  | 'feed corousel' 
  | 'desain promo';

export type OrderStatus = 
  | 'Order'          // Biru
  | 'Dikerjakan'     // Merah
  | 'Revisi'         // Kuning
  | 'Selesai'        // Hijau
  | 'Belum upload';  // Abu muda

export interface OrderGrafis {
  id: string;
  nomorOrder: string;
  kategori: OrderCategory;
  produk: OrderProduct;
  judul: string;
  keterangan: string;
  caption: string;
  deadline: string; // YYYY-MM-DD
  dibuatOleh: string;
  namaPerusahaan: string;
  dikerjakanOleh: string; // default kosong saat baru dibuat
  status: OrderStatus;
  createdAt: string;
  isDeleted: boolean;
  deletedAt?: string;
  deletedBy?: string;
  fileAttachment?: string;
  clientVideoUrl?: string;
}

export interface JadwalShooting {
  id: string;
  judul: string;
  keterangan: string;
  tanggal: string; // YYYY-MM-DD
  waktuWIB: string; // HH:mm
  waktuWITA: string; // HH:mm (WIB + 1 jam)
  lokasi?: string;
  dibuatOleh: string;
  picTeam?: string;
  status: 'Terjadwal' | 'Siap Shooting' | 'Selesai' | 'Ditunda' | 'Dibatalkan';
  createdAt: string;
  isDeleted: boolean;
  deletedAt?: string;
  deletedBy?: string;
  clientVideoUrl?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;
  detail: string;
}

export interface DeletedItem {
  id: string;
  originalId: string;
  type: 'order' | 'shooting' | 'showcase';
  judul: string;
  keterangan: string;
  deletedAt: string;
  deletedBy: string;
  data: OrderGrafis | JadwalShooting | ShowcaseItem;
}

export type ShowcasePlatform =
  | 'Google Drive'
  | 'Canva'
  | 'Capcut'
  | 'YouTube'
  | 'Instagram'
  | 'TikTok'
  | 'Facebook'
  | 'Lainnya';

export type ShowcaseMediaType = 'graphic' | 'video';

export type ShowcaseRevisionStage =
  | 'awaiting_user_approval'
  | 'user_approved_awaiting_upload'
  | 'completed';

export interface ShowcaseItem {
  id: string;
  orderId?: string;
  nomorOrder?: string;
  judul: string;
  kategori: OrderCategory;
  produk: OrderProduct;
  mediaType: ShowcaseMediaType;
  platform: ShowcasePlatform;
  postUrl: string;
  mediaDataUrl?: string;
  caption: string; // Catatan hasil Order dari Admin untuk ditinjau User
  revisionNote?: string; // Catatan revisi dari User untuk dilihat Admin
  revisionBy?: string;
  revisionUpdatedAt?: string;
  revisedAt?: string; // Waktu Admin mengunggah hasil revisi
  revisionStage?: ShowcaseRevisionStage; // Tahap persetujuan revisi & konfirmasi upload
  userApprovedAt?: string;
  userApprovedBy?: string;
  adminUploadConfirmedAt?: string;
  adminUploadConfirmedBy?: string;
  namaPerusahaan: string;
  dikerjakanOleh: string;
  uploadedAt: string; // YYYY-MM-DD
  publishedBy: string;
  createdAt: string;
  isDeleted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
}