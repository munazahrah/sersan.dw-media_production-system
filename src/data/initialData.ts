import { User, OrderGrafis, JadwalShooting, ActivityLog } from '../types';

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin_1',
    username: 'admin1',
    password: 'admin123',
    namaIdentitas: 'Siti Munawaroh',
    role: 'admin',
    divisi: 'Head of Production & Media Operations',
    lastPasswordChange: '2026-08-15T09:00:00.000Z',
  },
  {
    id: 'usr_perusahaan_1',
    username: 'perusahaan',
    password: 'klien123',
    namaIdentitas: 'PT Sinar Kreatif Nusantara',
    role: 'user',
    divisi: 'Klien Perusahaan Resmi',
    email: 'partnership@sinarkreatif.co.id',
    lastPasswordChange: '2026-06-10T08:00:00.000Z',
    autoExtendPasswordCycle: true,
    nomorHP: '021-8899-7700',
  }
];

export const INITIAL_ORDERS: OrderGrafis[] = [];

export const INITIAL_SHOOTING: JadwalShooting[] = [];

export const INITIAL_LOGS: ActivityLog[] = [];
