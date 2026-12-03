export type ServerTripMember = {
  id: string;
  username: string;
  displayName: string;
  avatarColor?: string | null;
  role: 'ORGANIZER' | 'MEMBER' | string;
};

export type ServerTrip = {
  id: string;
  teamId: string;
  title: string;
  destination: string;
  startsOn: string;
  endsOn: string;
  currency: string;
  budgetMinor: number;
  description: string;
  coverImageUrl?: string | null;
  role: string;
  members: ServerTripMember[];
  createdAt: string;
};

export type CreateTripInput = {
  title: string;
  destination: string;
  startsOn: string;
  endsOn: string;
  currency?: string;
  budgetMinor?: number;
  description?: string;
  coverImageUrl?: string | null;
};

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => null);
  return data?.message || fallback;
}

export async function fetchMyTrips(signal?: AbortSignal): Promise<ServerTrip[]> {
  const response = await fetch('/api/me/trips', {
    cache: 'no-store',
    signal,
  }).catch(error => {
    if (signal?.aborted) throw error;
    throw new Error('Сервер TravelSplit недоступен.');
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Не удалось загрузить поездки.'));
  }
  return response.json();
}

export async function createTrip(input: CreateTripInput): Promise<ServerTrip> {
  const response = await fetch('/api/trips', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }).catch(() => {
    throw new Error('Сервер TravelSplit недоступен.');
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Не удалось создать поездку.'));
  }
  return response.json();
}
