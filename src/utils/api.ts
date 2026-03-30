// ==========================================
// API Service - SalesPulse
// ==========================================

import type { User, Category, SubCategory, Objective, DailySale, UploadSession, ActivityItem } from '../types';

const API_BASE = '/api';

// Helper pour les appels authentifiés
async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers,
  };
  
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Erreur inconnue' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }
  
  return response.json();
}

// Helper pour les uploads de fichiers
async function uploadWithAuth(endpoint: string, formData: FormData) {
  const token = localStorage.getItem('token');
  
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
    body: formData,
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Erreur inconnue' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }
  
  return response.json();
}

export const api = {
  // ========== AUTHENTIFICATION ==========
  login: async (username: string, password: string): Promise<{ token: string; user: User }> => {
    return fetchWithAuth('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },
  
  register: async (username: string, email: string, password: string): Promise<{ message: string }> => {
    return fetchWithAuth('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
  },

  resendVerification: async (email: string): Promise<{ message: string }> => {
    return fetchWithAuth('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
  
  logout: async (): Promise<{ message: string }> => {
    return fetchWithAuth('/auth/logout', { method: 'POST' });
  },
  
  getMe: async (): Promise<{ user: User }> => {
    return fetchWithAuth('/auth/me');
  },
  
  // ========== UTILISATEURS ==========
  getUsers: async (): Promise<User[]> => {
    return fetchWithAuth('/users');
  },
  
  getUser: async (id: string): Promise<User> => {
    return fetchWithAuth(`/users/${id}`);
  },
  
  createUser: async (data: { username: string; email: string; role: string; passwordHash: string }): Promise<User> => {
    return fetchWithAuth('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  updateUser: async (id: string, data: Partial<User>): Promise<User> => {
    return fetchWithAuth(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  deleteUser: async (id: string): Promise<{ message: string }> => {
    return fetchWithAuth(`/users/${id}`, { method: 'DELETE' });
  },
  
  toggleUserActive: async (id: string): Promise<User> => {
    return fetchWithAuth(`/users/${id}/toggle-active`, { method: 'PATCH' });
  },
  
  // ========== CATÉGORIES ==========
  getCategories: async (activeOnly?: boolean): Promise<Category[]> => {
    const query = activeOnly ? '?active=true' : '';
    return fetchWithAuth(`/categories${query}`);
  },
  
  getCategory: async (id: string): Promise<Category> => {
    return fetchWithAuth(`/categories/${id}`);
  },
  
  createCategory: async (data: { name: string; description?: string; color?: string; icon?: string }): Promise<Category> => {
    return fetchWithAuth('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  updateCategory: async (id: string, data: Partial<Category>): Promise<Category> => {
    return fetchWithAuth(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  deleteCategory: async (id: string): Promise<{ message: string }> => {
    return fetchWithAuth(`/categories/${id}`, { method: 'DELETE' });
  },
  
  toggleCategoryActive: async (id: string): Promise<Category> => {
    return fetchWithAuth(`/categories/${id}/toggle-active`, { method: 'PATCH' });
  },
  
  // ========== SOUS-CATÉGORIES ==========
  getSubCategories: async (categoryId?: string, activeOnly?: boolean): Promise<SubCategory[]> => {
    let query = '';
    if (categoryId) query += `?categoryId=${categoryId}`;
    if (activeOnly) query += query ? '&active=true' : '?active=true';
    return fetchWithAuth(`/subcategories${query}`);
  },
  
  getSubCategory: async (id: string): Promise<SubCategory> => {
    return fetchWithAuth(`/subcategories/${id}`);
  },
  
  createSubCategory: async (data: { categoryId: string; name: string; code: string; keywords?: string[] }): Promise<SubCategory> => {
    return fetchWithAuth('/subcategories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  updateSubCategory: async (id: string, data: Partial<SubCategory>): Promise<SubCategory> => {
    return fetchWithAuth(`/subcategories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  deleteSubCategory: async (id: string): Promise<{ message: string }> => {
    return fetchWithAuth(`/subcategories/${id}`, { method: 'DELETE' });
  },
  
  // ========== OBJECTIFS ==========
  getObjectives: async (params?: { year?: number; month?: number; type?: string; categoryId?: string }): Promise<Objective[]> => {
    const query = new URLSearchParams();
    if (params?.year) query.append('year', String(params.year));
    if (params?.month) query.append('month', String(params.month));
    if (params?.type) query.append('type', params.type);
    if (params?.categoryId) query.append('categoryId', params.categoryId);
    const url = `/objectives${query.toString() ? `?${query}` : ''}`;
    return fetchWithAuth(url);
  },
  
  createObjective: async (data: { categoryId: string; objectiveType: string; year: number; month?: number | null; targetValue: number }): Promise<Objective> => {
    return fetchWithAuth('/objectives', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  updateObjective: async (id: string, data: Partial<Objective>): Promise<Objective> => {
    return fetchWithAuth(`/objectives/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  deleteObjective: async (id: string): Promise<{ message: string }> => {
    return fetchWithAuth(`/objectives/${id}`, { method: 'DELETE' });
  },
  
  // ========== VENTES JOURNALIÈRES ==========
  getDailySales: async (year?: number, month?: number, limit?: number): Promise<DailySale[]> => {
    const query = new URLSearchParams();
    if (year) query.append('year', String(year));
    if (month) query.append('month', String(month));
    if (limit) query.append('limit', String(limit));
    const url = `/daily-sales${query.toString() ? `?${query}` : ''}`;
    return fetchWithAuth(url);
  },
  
  deleteDailySalesMonth: async (year: number, month: number): Promise<{ deleted: number }> => {
    return fetchWithAuth(`/daily-sales/month?year=${year}&month=${month}`, { method: 'DELETE' });
  },
  
  // ========== UPLOAD ==========
  uploadFile: async (file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    return uploadWithAuth('/upload/process', formData);
  },
  
  getUploadSessions: async (): Promise<UploadSession[]> => {
    return fetchWithAuth('/upload/sessions');
  },
  
  deleteUploadSession: async (id: string): Promise<{ message: string }> => {
    return fetchWithAuth(`/upload/sessions/${id}`, { method: 'DELETE' });
  },
  
  downloadSampleExcel: async (): Promise<void> => {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE}/upload/sample-excel`, {
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors du téléchargement');
    }
    
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exemple_ventes_salespulse.xlsx';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  },
  
  dismissWarning: async (sessionId: string, warningId: string): Promise<{ message: string }> => {
    return fetchWithAuth('/upload/dismiss-warning', {
      method: 'POST',
      body: JSON.stringify({ sessionId, warningId }),
    });
  },
  
  // ========== DASHBOARD ==========
  getDashboardSummary: async (year: number, month: number, startDay?: number, endDay?: number): Promise<any> => {
    const query = new URLSearchParams();
    query.append('year', String(year));
    query.append('month', String(month));
    if (startDay) query.append('startDay', String(startDay));
    if (endDay) query.append('endDay', String(endDay));
    return fetchWithAuth(`/dashboard/summary?${query}`);
  },
  
  getDashboardTrend: async (year: number, month: number, startDay?: number, endDay?: number): Promise<any> => {
    const query = new URLSearchParams();
    query.append('year', String(year));
    query.append('month', String(month));
    if (startDay) query.append('startDay', String(startDay));
    if (endDay) query.append('endDay', String(endDay));
    return fetchWithAuth(`/dashboard/trend?${query}`);
  },
  
  getTopProducts: async (year: number, month: number, startDay?: number, endDay?: number, limit?: number): Promise<any> => {
    const query = new URLSearchParams();
    query.append('year', String(year));
    query.append('month', String(month));
    if (startDay) query.append('startDay', String(startDay));
    if (endDay) query.append('endDay', String(endDay));
    if (limit) query.append('limit', String(limit));
    return fetchWithAuth(`/dashboard/top-products?${query}`);
  },
  
  getMonthlyTrend: async (year: number, monthsBack?: number): Promise<any> => {
    const query = new URLSearchParams();
    query.append('year', String(year));
    if (monthsBack) query.append('monthsBack', String(monthsBack));
    return fetchWithAuth(`/dashboard/monthly-trend?${query}`);
  },
  
  getAvailableMonths: async (): Promise<{ value: string; label: string; year: number; month: number }[]> => {
    return fetchWithAuth('/dashboard/available-months');
  },
  
  // ========== ACTIVITÉS ==========
  getActivities: async (limit?: number): Promise<ActivityItem[]> => {
    const query = limit ? `?limit=${limit}` : '';
    return fetchWithAuth(`/activities${query}`);
  },
  
  // ========== HEALTH CHECK ==========
  health: async (): Promise<{ status: string }> => {
    const response = await fetch(`${API_BASE}/health`);
    return response.json();
  },
};

// Export helper pour les appels simples
export async function apiCall(endpoint: string, options?: RequestInit) {
  return fetchWithAuth(endpoint, options);
}

export default api;