import {
  User,
  OrderGrafis,
  JadwalShooting,
  ActivityLog,
  DeletedItem,
  OrderStatus,
  ShowcaseItem,
} from '../types';

const CURRENT_USER_KEY = 'sersan_dw_current_user';
const CSRF_TOKEN_KEY = 'sersan_dw_csrf_token';
export const LAST_ACTIVITY_KEY = 'sersan_dw_last_activity';
export const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
export const SESSION_EXPIRED_EVENT = 'sersan:session-expired';
const API_BASE = '/api/index.php';

function getCsrfToken(): string {
  try {
    return sessionStorage.getItem(CSRF_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setCsrfToken(token?: string): void {
  try {
    if (token) {
      sessionStorage.setItem(CSRF_TOKEN_KEY, token);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearLocalAuthStorage(): void {
  try {
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    sessionStorage.removeItem(CSRF_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

function notifySessionExpired(message?: string): void {
  clearLocalAuthStorage();
  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, {
      detail: {
        message:
          message ||
          'Sesi Anda telah berakhir karena tidak ada aktivitas selama 15 minute. Silakan login kembali.',
      },
    })
  );
}

async function apiRequest<T>(action: string, method = 'GET', body?: unknown): Promise<T> {
  if (action !== 'login' && action !== 'logout') {
    const lastActivity = StorageService.getLastActivity();
    if (lastActivity > 0 && Date.now() - lastActivity >= IDLE_TIMEOUT_MS) {
      notifySessionExpired();
      throw new Error('Sesi Anda telah berakhir karena tidak ada aktivitas selama 15 minute. Silakan login kembali.');
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (method !== 'GET') {
    const csrf = getCsrfToken();
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  const res = await fetch(`${API_BASE}?action=${encodeURIComponent(action)}`, {
    method,
    credentials: 'include',
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const json = await res.json().catch(() => ({}));

  if (res.status === 401 && action !== 'login') {
    notifySessionExpired(json?.message);
    throw new Error(json?.message || 'Sesi berakhir. Silakan login kembali.');
  }

  if (json && typeof json.csrfToken === 'string' && json.csrfToken) {
    setCsrfToken(json.csrfToken);
  }

  if (res.ok && action !== 'logout') {
    StorageService.touchActivity();
  }

  if (!res.ok && json.success === undefined) {
    throw new Error(json.message || 'Gagal terhubung ke server');
  }
  return json as T;
}

export const StorageService = {
  getLastActivity(): number {
    try {
      const raw = localStorage.getItem(LAST_ACTIVITY_KEY);
      return raw ? Number(raw) : 0;
    } catch {
      return 0;
    }
  },

  touchActivity(): void {
    try {
      if (localStorage.getItem(CURRENT_USER_KEY)) {
        localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      }
    } catch {
      // ignore storage errors
    }
  },

  isSessionIdleExpired(): boolean {
    const last = this.getLastActivity();
    return last > 0 && Date.now() - last >= IDLE_TIMEOUT_MS;
  },

  getCurrentUser(): User | null {
    try {
      if (this.isSessionIdleExpired()) {
        clearLocalAuthStorage();
        return null;
      }
      const raw = localStorage.getItem(CURRENT_USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },

  setCurrentUser(user: User): void {
    const { password: _omitted, ...safeUser } = user;
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(safeUser));
    if (!this.getLastActivity()) {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    }
  },

  async login(username: string, password: string): Promise<{ success: boolean; user?: User; message?: string }> {
    const res = await apiRequest<{ success: boolean; user?: User; csrfToken?: string; message?: string }>(
      'login',
      'POST',
      { username, password }
    );
    if (res.success && res.user) {
      if (res.csrfToken) setCsrfToken(res.csrfToken);
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      this.setCurrentUser(res.user);
    }
    return res;
  },

  async pingSession(): Promise<void> {
    await apiRequest('ping', 'GET');
  },

  async logout(): Promise<void> {
    await apiRequest('logout', 'POST', {}).catch(() => {});
    clearLocalAuthStorage();
  },

  // Users
  async getUsers(): Promise<User[]> {
    const res = await apiRequest<{ success: boolean; data: User[] }>('users', 'GET');
    return res.data || [];
  },

  async toggleAutoExtendCycle(userId: string): Promise<{ success: boolean; enabled: boolean; message: string }> {
    return apiRequest('toggle_auto_extend', 'POST', { userId });
  },

  async updateUserPassword(userId: string, newPassword: string, oldPassword?: string): Promise<{ success: boolean; message: string }> {
    return apiRequest('update_password', 'POST', {
      userId,
      newPassword,
      oldPassword,
      isAdminBypass: false,
    });
  },

  async adminResetPassword(userId: string, newPassword: string, reason?: string): Promise<{ success: boolean; message: string }> {
    return apiRequest('update_password', 'POST', {
      userId,
      newPassword,
      reason,
      isAdminBypass: true,
    });
  },

  async addUser(data: Omit<User, 'id' | 'lastPasswordChange'>): Promise<{ success: boolean; message: string; user?: User }> {
    return apiRequest('users', 'POST', data);
  },

  async deleteUser(userId: string): Promise<{ success: boolean; message: string }> {
    const res = await apiRequest<{ success: boolean; message: string }>('delete_user', 'POST', { userId });
    if (res.success && this.getCurrentUser()?.id === userId) {
      clearLocalAuthStorage();
    }
    return res;
  },

  // Orders
  async getOrders(): Promise<OrderGrafis[]> {
    const res = await apiRequest<{ success: boolean; data: OrderGrafis[] }>('orders', 'GET');
    return res.data || [];
  },

  async getActiveOrders(): Promise<OrderGrafis[]> {
    const all = await this.getOrders();
    return all.filter(o => !o.isDeleted);
  },

  async createOrder(data: Omit<OrderGrafis, 'id' | 'nomorOrder' | 'createdAt' | 'isDeleted' | 'dikerjakanOleh' | 'status'>): Promise<OrderGrafis> {
    const res = await apiRequest<{ success: boolean; data: OrderGrafis }>('orders', 'POST', data);
    return res.data;
  },

  async updateOrderStatus(orderId: string, status: OrderStatus, dikerjakanOleh?: string): Promise<boolean> {
    let resolvedStatus: OrderStatus = status;
    let resolvedPic = dikerjakanOleh;

    if (dikerjakanOleh !== undefined) {
      const trimmedPic = dikerjakanOleh.trim();
      resolvedPic = trimmedPic;
      if (trimmedPic && status === 'Order') {
        resolvedStatus = 'Dikerjakan';
      } else if (!trimmedPic && status === 'Dikerjakan') {
        resolvedStatus = 'Order';
      }
    }

    const res = await apiRequest<{ success: boolean }>('order_status', 'POST', {
      orderId,
      status: resolvedStatus,
      dikerjakanOleh: resolvedPic,
    });
    return res.success;
  },

  async updateOrderVideoLink(orderId: string, clientVideoUrl: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('order_video_link', 'POST', {
      orderId,
      clientVideoUrl: clientVideoUrl.trim(),
    });
    return res.success;
  },

  async deleteOrder(orderId: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('order_delete', 'POST', { orderId });
    return res.success;
  },

  async restoreOrder(orderId: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('order_restore', 'POST', { orderId });
    return res.success;
  },

  async permanentlyDeleteOrder(orderId: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('order_permanent_delete', 'POST', { orderId });
    return res.success;
  },

  // Jadwal Shooting
  async getShooting(): Promise<JadwalShooting[]> {
    const res = await apiRequest<{ success: boolean; data: JadwalShooting[] }>('shooting', 'GET');
    return res.data || [];
  },

  async getActiveShooting(): Promise<JadwalShooting[]> {
    const all = await this.getShooting();
    return all.filter(s => !s.isDeleted);
  },

  async createShooting(data: Omit<JadwalShooting, 'id' | 'createdAt' | 'isDeleted' | 'waktuWITA'> & { waktuWIB: string; waktuWITA?: string }): Promise<JadwalShooting> {
    const res = await apiRequest<{ success: boolean; data: JadwalShooting }>('shooting', 'POST', data);
    return res.data;
  },

  async markShootingCompleted(shootingId: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('shooting_complete', 'POST', { shootingId });
    return res.success;
  },

  async rescheduleShooting(
    shootingId: string,
    newData: { tanggal: string; waktuWIB: string; waktuWITA?: string; lokasi?: string; picTeam?: string; keterangan?: string }
  ): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('shooting_reschedule', 'POST', {
      shootingId,
      ...newData,
    });
    return res.success;
  },

  async deleteShooting(shootingId: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('shooting_delete', 'POST', { shootingId });
    return res.success;
  },

  async restoreShooting(shootingId: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('shooting_restore', 'POST', { shootingId });
    return res.success;
  },

  async permanentlyDeleteShooting(shootingId: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('shooting_permanent_delete', 'POST', { shootingId });
    return res.success;
  },

  // Recycle Bin (All deleted items: Order, Jadwal Shooting & Showcase)
  async getRecycleItems(): Promise<DeletedItem[]> {
    const [orders, shootings, showcases] = await Promise.all([
      this.getOrders(),
      this.getShooting(),
      this.getAllShowcaseItems(),
    ]);

    const deletedOrders: DeletedItem[] = orders
      .filter(o => o.isDeleted)
      .map(o => ({
        id: `del_ord_${o.id}`,
        originalId: o.id,
        type: 'order',
        judul: o.judul,
        keterangan: `Order Grafis #${o.nomorOrder} - Produk: ${o.produk} (${o.kategori})`,
        deletedAt: o.deletedAt || o.createdAt,
        deletedBy: o.deletedBy || 'Admin',
        data: o,
      }));

    const deletedShooting: DeletedItem[] = shootings
      .filter(s => s.isDeleted)
      .map(s => ({
        id: `del_sht_${s.id}`,
        originalId: s.id,
        type: 'shooting',
        judul: s.judul,
        keterangan: `Jadwal Shooting - Tanggal: ${s.tanggal} (${s.waktuWIB} WIB / ${s.waktuWITA} WITA)`,
        deletedAt: s.deletedAt || s.createdAt,
        deletedBy: s.deletedBy || 'Admin',
        data: s,
      }));

    const deletedShowcase: DeletedItem[] = showcases
      .filter(item => item.isDeleted)
      .map(item => ({
        id: `del_shw_${item.id}`,
        originalId: item.id,
        type: 'showcase',
        judul: item.judul,
        keterangan: `Showcase (${item.mediaType === 'video' ? 'Video' : 'Graphic Design'}) - ${item.produk} (${item.platform})`,
        deletedAt: item.deletedAt || item.createdAt,
        deletedBy: item.deletedBy || item.publishedBy || 'Admin',
        data: item,
      }));

    return [...deletedOrders, ...deletedShooting, ...deletedShowcase].sort(
      (a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
    );
  },

  // Activity Logs
  async getLogs(): Promise<ActivityLog[]> {
    const res = await apiRequest<{ success: boolean; data: ActivityLog[] }>('logs', 'GET');
    return res.data || [];
  },

  async deleteLog(logId: string): Promise<void> {
    await apiRequest(`logs&id=${encodeURIComponent(logId)}`, 'DELETE');
  },

  async clearLogs(): Promise<void> {
    await apiRequest('logs', 'DELETE');
  },

  // Showcase
  async getAllShowcaseItems(): Promise<ShowcaseItem[]> {
    const res = await apiRequest<{ success: boolean; data: ShowcaseItem[] }>('showcase', 'GET');
    return res.data || [];
  },

  async getShowcaseItems(): Promise<ShowcaseItem[]> {
    const all = await this.getAllShowcaseItems();
    return all.filter(item => !item.isDeleted);
  },

  async createShowcaseItem(
    data: Omit<ShowcaseItem, 'id' | 'createdAt'>
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    return apiRequest<{ success: boolean; item?: ShowcaseItem; message: string }>(
      'showcase',
      'POST',
      data
    );
  },

  async updateShowcaseItem(
    id: string,
    data: Partial<Omit<ShowcaseItem, 'id' | 'createdAt'>>
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    return apiRequest<{ success: boolean; item?: ShowcaseItem; message: string }>(
      'showcase_update',
      'POST',
      { id, ...data }
    );
  },

  async deleteShowcaseItem(id: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('showcase_delete', 'POST', { id });
    return res.success;
  },

  async restoreShowcaseItem(id: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('showcase_restore', 'POST', { id });
    return res.success;
  },

  async permanentlyDeleteShowcaseItem(id: string): Promise<boolean> {
    const res = await apiRequest<{ success: boolean }>('showcase_permanent_delete', 'POST', { id });
    return res.success;
  },

  async updateShowcaseRevision(
    id: string,
    revisionNote: string
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    return apiRequest<{ success: boolean; item?: ShowcaseItem; message: string }>(
      'showcase_revision',
      'POST',
      { id, revisionNote }
    );
  },

  async approveShowcaseRevision(
    id: string
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    return apiRequest<{ success: boolean; item?: ShowcaseItem; message: string }>(
      'showcase_approve',
      'POST',
      { id }
    );
  },

  async confirmShowcaseUpload(
    id: string
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    return apiRequest<{ success: boolean; item?: ShowcaseItem; message: string }>(
      'showcase_confirm_upload',
      'POST',
      { id }
    );
  },
};