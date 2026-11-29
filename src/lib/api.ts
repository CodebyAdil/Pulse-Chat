import type {
  AuthResponse,
  Conversation,
  Group,
  GroupMember,
  Message,
  User,
} from './types';

const API_URL = (import.meta.env.VITE_API_URL as string) || 'http://localhost:5000';
const TOKEN_KEY = 'chat_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const msg = data?.error ?? `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

// ---- auth ----
export const api = {
  signUp: (email: string, password: string, displayName: string) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    }),

  signIn: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => request<User>('/api/auth/me'),

  // ---- users ----
  listUsers: () => request<User[]>('/api/users'),

  // ---- conversations ----
  listConversations: () => request<Conversation[]>('/api/conversations'),

  getMessages: (conversationId: string, type: 'direct' | 'group') =>
    request<Message[]>(`/api/messages?conversationId=${conversationId}&type=${type}`),

  sendMessage: (content: string, recipientId: string | null, groupId: string | null) =>
    request<Message>('/api/messages', {
      method: 'POST',
      body: JSON.stringify({ content, recipientId, groupId }),
    }),

  deleteMessage: (id: string) =>
    request<void>(`/api/messages/${id}`, { method: 'DELETE' }),

  // ---- groups ----
  createGroup: (name: string, memberIds: string[]) =>
    request<Group>('/api/groups', {
      method: 'POST',
      body: JSON.stringify({ name, memberIds }),
    }),

  getGroupMembers: (groupId: string) =>
    request<GroupMember[]>(`/api/groups/${groupId}/members`),
};
