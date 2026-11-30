import { useSyncExternalStore } from 'react';
import { createWorkspace, type Workspace } from './workspace';

export const WORKSPACE_KEY = 'travelsplit-react-workspace-v1';
let persistenceWarning = '';
function load(): Workspace {
  try {
    const value = JSON.parse(localStorage.getItem(WORKSPACE_KEY) || 'null');
    if (value?.version === 1 && ['users', 'trips', 'teams', 'memberships', 'invitations', 'bookings', 'albums', 'media', 'places', 'favorites'].every(key => Array.isArray(value[key])) && value.users.some((user: { id: string }) => user.id === value.currentUserId) && value.routeStops && typeof value.routeStops === 'object') return value;
    if (value) persistenceWarning = 'Сохранённые данные не распознаны. Исходная запись оставлена в браузере; загружены демо-данные.';
  } catch { persistenceWarning = 'Не удалось прочитать данные браузера. Загружены демо-данные.'; }
  return createWorkspace();
}
let snapshot = load();
const listeners = new Set<() => void>();
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function updateWorkspace(recipe: (draft: Workspace) => void) {
  const draft = structuredClone(snapshot);
  recipe(draft);
  try { localStorage.setItem(WORKSPACE_KEY, JSON.stringify(draft)); }
  catch { throw Error('Не удалось сохранить изменения. Проверьте свободное место и доступность хранилища браузера.'); }
  snapshot = draft;
  listeners.forEach(listener => listener());
}
window.addEventListener('storage', event => {
  if (event.key !== WORKSPACE_KEY) return;
  snapshot = load();
  listeners.forEach(listener => listener());
});
export function useWorkspace() { return useSyncExternalStore(subscribe, () => snapshot); }
export const getWorkspace = () => snapshot;
export const getPersistenceWarning = () => persistenceWarning;
