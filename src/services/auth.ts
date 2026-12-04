import { User } from '../types';

type ApiUser = {
  id: string;
  username: string;
  nama_identitas: string;
  role: 'admin' | 'user';
  divisi?: string | null;
  email?: string | null;
  nomor_hp?: string | null;
  last_password_change?: string | null;
  auto_extend_password_cycle?: number | boolean | string | null;
};

type AuthResponse = {
  success: boolean;
  message?: string;
  user?: ApiUser;
};

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const AUTH_ENDPOINT = `${API_BASE_URL}/auth.php`;

function mapApiUser(data: ApiUser): User {
  const lastPasswordChange = data.last_password_change
    ? data.last_password_change.replace(' ', 'T')
    : new Date().toISOString();

  return {
    id: data.id,
    username: data.username,
    namaIdentitas: data.nama_identitas,
    role: data.role === 'admin' ? 'admin' : 'user',
    divisi: data.divisi || '-',
    email: data.email || undefined,
    nomorHP: data.nomor_hp || undefined,
    lastPasswordChange,
    autoExtendPasswordCycle:
      data.auto_extend_password_cycle === true ||
      data.auto_extend_password_cycle === 1 ||
      data.auto_extend_password_cycle === '1',
  };
}

async function readResponse(response: Response): Promise<AuthResponse> {
  const payload = await response.json().catch(() => null) as AuthResponse | null;

  if (!payload) {
    throw new Error('Respons server tidak valid. Pastikan backend PHP berjalan.');
  }

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || 'Permintaan autentikasi gagal.');
  }

  return payload;
}

export const AuthService = {
  async login(username: string, password: string): Promise<User> {
    const response = await fetch(`${AUTH_ENDPOINT}?action=login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const payload = await readResponse(response);
    if (!payload.user) {
      throw new Error('Data pengguna tidak diterima dari server.');
    }

    return mapApiUser(payload.user);
  },

  async me(): Promise<User | null> {
    const response = await fetch(`${AUTH_ENDPOINT}?action=me`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });

    if (response.status === 401) return null;

    const payload = await readResponse(response);
    return payload.user ? mapApiUser(payload.user) : null;
  },

  async logout(): Promise<void> {
    const response = await fetch(`${AUTH_ENDPOINT}?action=logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    await readResponse(response);
  },
};
