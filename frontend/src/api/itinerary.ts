export type ItineraryItem = {
  id: string;
  tripId: string;
  date: string;
  time: string | null;
  title: string;
  location: string | null;
  notes: string | null;
  sortOrder: number;
  createdAt: string;
};

export type CreateItineraryItemInput = {
  date: string;
  time?: string | null;
  title: string;
  location?: string | null;
  notes?: string | null;
};

export type UpdateItineraryItemInput = {
  date?: string;
  time?: string | null;
  clearTime?: boolean;
  title?: string;
  location?: string | null;
  notes?: string | null;
  sortOrder?: number;
};

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return data?.message || fallback;
}

export async function fetchItinerary(tripId: string, signal?: AbortSignal): Promise<ItineraryItem[]> {
  const response = await fetch(`/api/trips/${encodeURIComponent(tripId)}/itinerary`, {
    cache: 'no-store',
    signal,
  }).catch(error => {
    if (signal?.aborted) throw error;
    throw new Error('Сервер TravelSplit недоступен.');
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Не удалось загрузить маршрут по дням.'));
  }
  return response.json();
}

export async function createItineraryItem(tripId: string, input: CreateItineraryItemInput): Promise<ItineraryItem> {
  const response = await fetch(`/api/trips/${encodeURIComponent(tripId)}/itinerary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }).catch(() => {
    throw new Error('Сервер TravelSplit недоступен.');
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Не удалось добавить остановку.'));
  }
  return response.json();
}

export async function updateItineraryItem(
  tripId: string,
  itemId: string,
  input: UpdateItineraryItemInput
): Promise<ItineraryItem> {
  const response = await fetch(
    `/api/trips/${encodeURIComponent(tripId)}/itinerary/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }
  ).catch(() => {
    throw new Error('Сервер TravelSplit недоступен.');
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Не удалось обновить остановку.'));
  }
  return response.json();
}

export async function deleteItineraryItem(tripId: string, itemId: string): Promise<void> {
  const response = await fetch(
    `/api/trips/${encodeURIComponent(tripId)}/itinerary/${encodeURIComponent(itemId)}`,
    {
      method: 'DELETE',
    }
  ).catch(() => {
    throw new Error('Сервер TravelSplit недоступен.');
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Не удалось удалить остановку.'));
  }
}
