export type User = { id: string; username: string; name: string; email: string; avatarBg?: string };

const sampleTripIds = ['altai', 'norway', 'switzerland', 'italy', 'japan'];
export const getSampleTrips = (user: User) => ['admin', 'demo'].includes(user.username) ? sampleTripIds : [];

async function request<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/auth' + path, {
    cache: 'no-store',
    signal,
    ...(body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  }).catch(error => {
    if (signal?.aborted) throw error;
    throw new Error('Сервер TravelSplit недоступен.');
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw Object.assign(new Error(data?.message || 'Сервер TravelSplit недоступен.'), { status: response.status });
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export async function getInitialUser(signal?: AbortSignal) {
  try { return await request<User>('/me', undefined, signal); }
  catch (error) {
    if ((error as { status?: number }).status === 401) return null;
    throw error;
  }
}
export const loginUser = (identifier: string, password: string) => request<User>('/login', { identifier, password });
export const loginDemo = () => request<User>('/demo', {});
export const registerUser = (body: { name: string; username: string; email: string; password: string; avatarBg: string }) =>
  request<User>('/register', body);
export async function logoutToLanding() {
  await request<void>('/logout', {});
  history.replaceState(null, '', '/');
  window.location.reload();
}
export const createTelegramLink = () => request<{ code: string }>('/telegram-link', {});

export const AVATAR_PALETTE = [
  { id: 'forest', name: 'Хвойный лес', color: '#3b6555' },
  { id: 'ocean', name: 'Океан', color: '#3d6b7b' },
  { id: 'slate', name: 'Скалистый', color: '#4a6572' },
  { id: 'terracotta', name: 'Глина', color: '#8c5a47' },
  { id: 'berry', name: 'Вереск', color: '#7c5866' },
  { id: 'amber', name: 'Закат', color: '#8f6a36' },
];

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) {
    const single = parts[0];
    return (single.slice(0, 2) || single[0]).toUpperCase();
  }
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
