import { ShowcaseItem, User } from '../types';

const API_BASE = '/api/showcase';

export const showcaseApi = {
  async fetchAll(currentUser: User): Promise<ShowcaseItem[]> {
    const params = new URLSearchParams({
      role: currentUser.role,
      namaIdentitas: currentUser.namaIdentitas,
    });
    const res = await fetch(`${API_BASE}?${params.toString()}`);
    const data = await res.json();
    return data.success ? data.items : [];
  },

  async create(
    payload: Omit<ShowcaseItem, 'id' | 'createdAt'>,
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    const res = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async update(
    id: string,
    payload: Partial<Omit<ShowcaseItem, 'id' | 'createdAt'>>,
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    const res = await fetch(`${API_BASE}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async remove(id: string): Promise<void> {
    await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
  },

  async submitRevision(
    id: string,
    revisionNote: string,
    revisionBy: string,
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    const res = await fetch(`${API_BASE}/${id}/revision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revisionNote, revisionBy }),
    });
    return res.json();
  },

  async approveRevision(
    id: string,
    approvedBy: string,
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    const res = await fetch(`${API_BASE}/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvedBy }),
    });
    return res.json();
  },

  async confirmUpload(
    id: string,
    confirmedBy: string,
  ): Promise<{ success: boolean; item?: ShowcaseItem; message: string }> {
    const res = await fetch(`${API_BASE}/${id}/confirm-upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmedBy }),
    });
    return res.json();
  },
};