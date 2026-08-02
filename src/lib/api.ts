// API utility for making authenticated requests
const API_BASE = '';

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

async function parseJsonResponse(response: Response, endpoint: string) {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      // Fall through to text handling if json parsing fails
    }
  }

  const text = await response.text();
  if (text.startsWith('<!DOCTYPE') || text.startsWith('<html') || contentType.includes('text/html')) {
    throw new Error(`Server returned HTML instead of JSON (${response.status} ${response.statusText}) for ${endpoint}`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(text.trim() || `Server error (${response.status} ${response.statusText})`);
  }
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {} } = options;

  // Get token from localStorage
  let token = '';
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('cli-auth-storage');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        token = parsed?.state?.token || '';
      } catch {
        // ignore
      }
    }
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await parseJsonResponse(response, endpoint);

  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export const authApi = {
  signup: (data: Record<string, unknown>) => apiRequest('/api/auth/signup', { method: 'POST', body: data }),
  login: (employeeId: string, password: string) =>
    apiRequest('/api/auth/login', { method: 'POST', body: { employeeId, password } }),
  getMe: () => apiRequest('/api/auth/me'),
  validateEmployee: (employeeId: string) =>
    apiRequest('/api/auth/validate-employee', { method: 'POST', body: { employeeId } }),
};

export const footPlateApi = {
  submit: (data: Record<string, unknown>) => apiRequest('/api/foot-plate', { method: 'POST', body: data }),
  getAll: (params?: string) => apiRequest(`/api/foot-plate${params ? `?${params}` : ''}`),
  getById: (id: string) => apiRequest(`/api/foot-plate/${id}`),
  delete: (id: string) => apiRequest(`/api/foot-plate/${id}`, { method: 'DELETE' }),
  updateStatus: (id: string, status: string) => apiRequest(`/api/foot-plate/${id}/status`, { method: 'PATCH', body: { status } }),
  updateNotes: (id: string, notes: string) => apiRequest(`/api/reports/${id}/notes`, { method: 'PATCH', body: { notes, reportType: 'footplate' } }),
};

export const ambushApi = {
  submit: (data: Record<string, unknown>) => apiRequest('/api/ambush', { method: 'POST', body: data }),
  getAll: (params?: string) => apiRequest(`/api/ambush${params ? `?${params}` : ''}`),
  getById: (id: string) => apiRequest(`/api/ambush/${id}`),
  delete: (id: string) => apiRequest(`/api/ambush/${id}`, { method: 'DELETE' }),
  updateStatus: (id: string, status: string) => apiRequest(`/api/ambush/${id}/status`, { method: 'PATCH', body: { status } }),
  updateNotes: (id: string, notes: string) => apiRequest(`/api/reports/${id}/notes`, { method: 'PATCH', body: { notes, reportType: 'ambush' } }),
};

export const counselingApi = {
  submit: (data: Record<string, unknown>) => apiRequest('/api/counseling', { method: 'POST', body: data }),
  getAll: (params?: string) => apiRequest(`/api/counseling${params ? `?${params}` : ''}`),
  getById: (id: string) => apiRequest(`/api/counseling/${id}`),
  delete: (id: string) => apiRequest(`/api/counseling/${id}`, { method: 'DELETE' }),
  updateStatus: (id: string, status: string) => apiRequest(`/api/counseling/${id}/status`, { method: 'PATCH', body: { status } }),
};

export const speedometerApi = {
  submit: (data: Record<string, unknown>) => apiRequest('/api/speedometer', { method: 'POST', body: data }),
  getAll: (params?: string) => apiRequest(`/api/speedometer${params ? `?${params}` : ''}`),
  getById: (id: string) => apiRequest(`/api/speedometer/${id}`),
  delete: (id: string) => apiRequest(`/api/speedometer/${id}`, { method: 'DELETE' }),
  updateStatus: (id: string, status: string) => apiRequest(`/api/speedometer/${id}/status`, { method: 'PATCH', body: { status } }),
};

export const crewApi = {
  getAll: (params?: string) => apiRequest(`/api/crew${params ? `?${params}` : ''}`),
  add: (data: { name: string; phone?: string; crewId: string }) => apiRequest('/api/crew', { method: 'POST', body: data }),
  update: (data: { id: string; name?: string; phone?: string; crewId?: string }) => apiRequest('/api/crew', { method: 'PATCH', body: data }),
  delete: (id: string) => apiRequest(`/api/crew?id=${id}`, { method: 'DELETE' }),
};

export const uploadApi = {
  upload: async (file: File, folder?: string): Promise<{ url: string; filename: string }> => {
    let token = '';
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cli-auth-storage');
      if (stored) {
        try { token = JSON.parse(stored)?.state?.token || ''; } catch { /* ignore */ }
      }
    }
    const formData = new FormData();
    formData.append('file', file);
    if (folder) formData.append('folder', folder);
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await parseJsonResponse(response, '/api/upload');
    if (!response.ok) throw new Error(data?.error || 'Upload failed');
    return data;
  },
};

export const adminApi = {
  getDashboard: (period?: string) => apiRequest(`/api/admin/dashboard?period=${period || 'month'}`),
  getDailySummary: () => apiRequest<{ date: string; totalReports: number; newReports: number; reviewedReports: number; flaggedReports: number; topPerformers: Array<{ name: string; employeeId: string; count: number }>; gaps: number; summary: string }>('/api/admin/daily-summary'),
  getUsers: () => apiRequest('/api/admin/users'),
  addUser: (data: { name: string; employeeId: string; phone: string; email?: string; hq?: string; password: string }) =>
    apiRequest('/api/admin/users', { method: 'POST', body: data }),
  updateUser: (userId: string, isActive: boolean) =>
    apiRequest('/api/admin/users', { method: 'PATCH', body: { userId, isActive } }),
  seedAdmin: (employeeId: string, password: string, token: string) =>
    apiRequest('/api/admin/seed', { method: 'POST', body: { employeeId, password }, headers: { Authorization: `Bearer ${token}` } }),

  resetUserPassword: (userId: string, newPassword: string) =>
    apiRequest(`/api/admin/users/${userId}/password`, { method: 'PATCH', body: { newPassword } }),
  getHealth: () => apiRequest('/api/health'),
  getAuditLogs: (params?: string) => apiRequest(`/api/admin/audit-logs${params ? `?${params}` : ''}`),
  exportBackup: () => {
    let token = '';
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cli-auth-storage');
      if (stored) {
        try { token = JSON.parse(stored)?.state?.token || ''; } catch { /* ignore */ }
      }
    }
    return `/api/admin/backup?token=${encodeURIComponent(token)}`;
  },
  importBackup: (file: File) => {
    let token = '';
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cli-auth-storage');
      if (stored) {
        try { token = JSON.parse(stored)?.state?.token || ''; } catch { /* ignore */ }
      }
    }
    const formData = new FormData();
    formData.append('file', file);
    return fetch('/api/admin/backup', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    }).then(async r => {
      const data = await parseJsonResponse(r, '/api/admin/backup');
      if (!r.ok) throw new Error(data?.error || 'Import failed');
      return data;
    });
  },
};

export const reportsApi = {
  getStatusStats: () => apiRequest<{ submitted: number; reviewed: number; flagged: number }>('/api/reports/status-stats'),
  exportData: (params: string) => apiRequest(`/api/reports/export?${params}`),
  getPdfUrl: (params: string) => {
    let token = '';
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cli-auth-storage');
      if (stored) {
        try { token = JSON.parse(stored)?.state?.token || ''; } catch { /* ignore */ }
      }
    }
    return `/api/reports/pdf?${params}&token=${encodeURIComponent(token)}`;
  },
};

export const activityApi = {
  getRecent: () => apiRequest('/api/recent-activity'),
};

export const userApi = {
  updateProfile: (data: Record<string, unknown>) => apiRequest('/api/user/profile', { method: 'PATCH', body: data }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest('/api/user/password', { method: 'PATCH', body: { currentPassword, newPassword } }),
  getMonthlyChart: () => apiRequest<Array<{ month: string; footPlate: number; ambush: number }>>('/api/user/monthly-chart'),
};

export const adminUserApi = {
  getUserDetail: (userId: string) => apiRequest(`/api/admin/users/${userId}`),
  getCLIStats: (userId: string) => apiRequest(`/api/admin/cli/${userId}/stats`),
};

export const userStatsApi = {
  getStats: () => apiRequest('/api/user/stats'),
};

export const announcementApi = {
  getAll: () => apiRequest('/api/announcements'),
  create: (data: Record<string, unknown>) => apiRequest('/api/announcements', { method: 'POST', body: data }),
  delete: (id: string) => apiRequest(`/api/announcements/${id}`, { method: 'DELETE' }),
};

export const messagesApi = {
  send: (data: { receiverId: string; message: string }) => apiRequest('/api/messages', { method: 'POST', body: data }),
  getConversation: (otherUserId: string) => apiRequest(`/api/messages?userId=${otherUserId}`),
  getUnreadCount: () => apiRequest<{ count: number }>('/api/messages?unread=true'),
  markAsRead: (otherUserId: string) => apiRequest(`/api/messages`, { method: 'PATCH', body: { userId: otherUserId } }),
};

export const adminGapsApi = {
  getGaps: () => apiRequest('/api/admin/gaps'),
};

export const reminderApi = {
  send: (data: {
    receiverId?: string;
    recipientUserId?: string;
    all?: boolean;
    title?: string;
    message: string;
    reportType?: string;
    dueDate?: string;
    priority?: string;
    status?: string;
    emailEnabled?: boolean;
    smsEnabled?: boolean;
    appNotificationEnabled?: boolean;
  }) =>
    apiRequest('/api/admin/remind', { method: 'POST', body: data }),
  getHistory: (limit?: number, offset?: number) =>
    apiRequest(`/api/admin/remind?limit=${limit || 20}&offset=${offset || 0}`),
};

export const remindersApi = {
  getReceived: () => apiRequest('/api/reminders/received'),
  acknowledge: (reminderId: string) =>
    apiRequest('/api/reminders/received', { method: 'PATCH', body: { reminderId, status: 'acknowledged' } }),
  complete: (reminderId: string) =>
    apiRequest('/api/reminders/received', { method: 'PATCH', body: { reminderId, status: 'completed' } }),
};

export const cliSummaryApi = {
  getUrl: (userId: string) => {
    let token = '';
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cli-auth-storage');
      if (stored) {
        try { token = JSON.parse(stored)?.state?.token || ''; } catch { /* ignore */ }
      }
    }
    return `/api/reports/cli-summary?userId=${userId}&token=${encodeURIComponent(token)}`;
  },
};

export const staffApi = {
  getAll: (params?: string) => apiRequest(`/api/staff${params ? `?${params}` : ''}`),
  getGlobal: (search?: string) => apiRequest(`/api/staff/global${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  add: (data: { type: string; name?: string; employeeId: string; phone?: string; lobby?: string }) =>
    apiRequest('/api/staff', { method: 'POST', body: data }),
  update: (data: { id: string; name?: string; phone?: string; lobby?: string }) =>
    apiRequest(`/api/staff/${data.id}`, { method: 'PATCH', body: { name: data.name, phone: data.phone, lobby: data.lobby } }),
  delete: (id: string) => apiRequest(`/api/staff/${id}`, { method: 'DELETE' }),
  importExcel: async (file: File): Promise<{ success: boolean; imported: number; skipped: number; errors: string[] }> => {
    let token = '';
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('cli-auth-storage');
      if (stored) {
        try { token = JSON.parse(stored)?.state?.token || ''; } catch { /* ignore */ }
      }
    }
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch('/api/staff/import', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await parseJsonResponse(response, '/api/staff/import');
    if (!response.ok) throw new Error(data?.error || 'Import failed');
    return data;
  },
};
