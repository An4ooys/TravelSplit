import { trips as editorialTrips, type Trip, type Member } from './trips';
import { participantSeed } from './participantData';
import type { ServerTrip } from './api/trips';

export type User = { id: string; username: string; displayName: string; serverAccount?: boolean };
export type Journey = Trip & { teamId: string; start: string; end: string; notes: string; status: 'planned' | 'completed'; serverSynced?: boolean };
export type Invitation = { id: string; teamId: string; inviterUserId: string; inviteeUserId: string; status: 'PENDING' | 'ACCEPTED' | 'DECLINED' };
export type Booking = { id: string; tripId: string; type: string; title: string; date: string; code: string; amount: number; currency: string };
export type Stop = { id: string; lat: number; lon: number; name: string; notes: string };
export type Place = Stop & { country: string };
export type Album = { id: string; tripId: string; title: string; description: string; createdByUserId: string };
export type Media = { id: string; tripId: string; albumId: string; uploadedByUserId: string; originalName: string };
export type Workspace = {
  version: 1;
  currentUserId: string;
  users: User[];
  trips: Journey[];
  teams: { id: string; ownerUserId: string }[];
  memberships: { teamId: string; userId: string }[];
  invitations: Invitation[];
  bookings: Booking[];
  albums: Album[];
  media: Media[];
  places: Place[];
  routeStops: Record<string, Stop[]>;
  favorites: string[];
};

export const newId = () => crypto.randomUUID();
export const normalizeUsername = (value: string) => value.trim().replace(/^@/, '').toLowerCase();
export const initials = (name: string) => name.split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();
export function dateLabel(start: string, end: string) {
  const format = (value: string) => new Date(value + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${format(start)} — ${format(end)}`;
}
export function dayCount(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;
}
function validDate(value: string) {
  const time = Date.parse(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
export function canView(state: Workspace, tripId: string, userId = state.currentUserId) {
  const trip = state.trips.find(item => item.id === tripId);
  return !!trip && state.memberships.some(item => item.teamId === trip.teamId && item.userId === userId);
}
export function canManage(state: Workspace, tripId: string) {
  const trip = state.trips.find(item => item.id === tripId);
  return !!trip && state.teams.some(team => team.id === trip.teamId && team.ownerUserId === state.currentUserId);
}
export function tripMembers(state: Workspace, tripId: string): Member[] {
  const trip = state.trips.find(item => item.id === tripId);
  return state.memberships.filter(item => item.teamId === trip?.teamId).flatMap(item => {
    const user = state.users.find(user => user.id === item.userId);
    if (!user) return [];
    return [{ name: user.displayName, username: user.username, initials: initials(user.displayName), role: state.teams.some(team => team.id === item.teamId && team.ownerUserId === user.id) ? 'Организатор' : 'Участник' }];
  });
}

export function createWorkspace(): Workspace {
  const users: User[] = [
    { id: 'demo-anna', username: 'anna', displayName: 'Анна' },
    { id: 'demo-maria', username: 'maria', displayName: 'Мария' },
    { id: 'demo-dmitry', username: 'dmitry', displayName: 'Дмитрий' },
    { id: 'demo-ivan', username: 'ivan', displayName: 'Иван' },
  ];
  const dates = [['2027-06-14', '2027-06-20'], ['2027-09-04', '2027-09-11'], ['2027-12-06', '2027-12-13']];
  const trips: Journey[] = editorialTrips.map((trip, index) => ({ ...structuredClone(trip), teamId: `team-${trip.id}`, start: dates[index][0], end: dates[index][1], notes: trip.description, status: 'planned' }));
  for (const source of participantSeed.trips.filter(item => !trips.some(trip => trip.id === item.id))) {
    trips.push({ id: source.id, teamId: `team-${source.id}`, place: source.name.ru, destination: source.country.ru, dates: dateLabel(source.start, source.end), start: source.start, end: source.end, duration: `${dayCount(source.start, source.end)} дней`, status: source.status === 'completed' ? 'completed' : 'planned', description: source.notes.ru, notes: source.notes.ru, image: '', next: 'Новые открытия', nextWhen: 'Планируем вместе', budget: 0, expenses: [], bookings: [], itinerary: [], timeZone: source.id === 'italy' ? 'Europe/Rome' : 'Asia/Tokyo', members: [editorialTrips[0].members[0], { name: 'Иван', username: 'ivan', role: 'Участник', initials: 'ИВ' }] });
  }
  return {
    version: 1, currentUserId: 'demo-anna', users, trips,
    teams: trips.map(trip => ({ id: trip.teamId, ownerUserId: 'demo-anna' })),
    memberships: trips.flatMap(trip => trip.members.map(member => ({ teamId: trip.teamId, userId: users.find(user => user.username === member.username)!.id }))),
    invitations: [], bookings: participantSeed.bookings.map(booking => ({ ...booking, amount: Number(booking.amount) })),
    albums: [], media: [], routeStops: {}, favorites: [],
    places: participantSeed.places.map(place => ({ id: place.id, name: place.city, country: place.country, lat: place.lat, lon: place.lon, notes: '' })),
  };
}

export function invite(state: Workspace, tripId: string, username: string) {
  if (!canManage(state, tripId)) throw Error('Приглашать участников может организатор.');
  const trip = state.trips.find(item => item.id === tripId)!;
  const user = state.users.find(user => user.username === normalizeUsername(username));
  if (!user) throw Error('Username не найден. Сначала создайте демо-профиль в меню профиля.');
  if (state.memberships.some(item => item.teamId === trip.teamId && item.userId === user.id)) throw Error('Этот человек уже участвует в поездке.');
  if (state.invitations.some(item => item.teamId === trip.teamId && item.inviteeUserId === user.id && item.status === 'PENDING')) throw Error('Приглашение уже отправлено.');
  state.invitations.push({ id: newId(), teamId: trip.teamId, inviteeUserId: user.id, inviterUserId: state.currentUserId, status: 'PENDING' });
}
export function respond(state: Workspace, id: string, accept: boolean) {
  const invitation = state.invitations.find(item => item.id === id);
  if (!invitation || invitation.inviteeUserId !== state.currentUserId || invitation.status !== 'PENDING') throw Error('Это приглашение недоступно или уже обработано.');
  if (accept && !state.memberships.some(item => item.teamId === invitation.teamId && item.userId === state.currentUserId)) state.memberships.push({ teamId: invitation.teamId, userId: state.currentUserId });
  invitation.status = accept ? 'ACCEPTED' : 'DECLINED';
}
export function addUser(state: Workspace, displayName: string, raw: string) {
  const username = normalizeUsername(raw);
  if (!displayName.trim() || displayName.trim().length > 40) throw Error('Имя должно содержать от 1 до 40 символов.');
  if (!/^[a-z0-9_.-]{3,30}$/.test(username)) throw Error('Username: 3–30 латинских букв, цифр, точек, _ или -.');
  if (state.users.some(user => user.username === username)) throw Error('Этот username уже занят.');
  state.users.push({ id: newId(), username, displayName: displayName.trim() });
}
export function addJourney(state: Workspace, values: { place: string; destination: string; start: string; end: string; notes: string; budget: number }) {
  if (!values.place.trim() || !values.destination.trim() || !validDate(values.start) || !validDate(values.end) || dayCount(values.start, values.end) < 1 || dayCount(values.start, values.end) > 366 || !Number.isFinite(values.budget) || values.budget < 0) throw Error('Проверьте название, бюджет и даты поездки (до 366 дней).');
  const id = newId(), teamId = newId();
  state.teams.push({ id: teamId, ownerUserId: state.currentUserId });
  state.memberships.push({ teamId, userId: state.currentUserId });
  state.trips.push({ ...values, id, teamId, dates: dateLabel(values.start, values.end), duration: `${dayCount(values.start, values.end)} дней`, description: values.notes, status: 'planned', image: '', next: 'Новые открытия', nextWhen: 'Планируем вместе', members: [], expenses: [], bookings: [], itinerary: [], timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  return id;
}
export function requireTrip(state: Workspace, tripId: string) {
  if (!canView(state, tripId)) throw Error('Поездка недоступна выбранному демо-профилю.');
  return state.trips.find(item => item.id === tripId)!;
}
export function addBooking(state: Workspace, booking: Omit<Booking, 'id'>) {
  requireTrip(state, booking.tripId);
  if (!booking.title.trim() || !Number.isFinite(booking.amount) || booking.amount < 0 || !validDate(booking.date) || !['RUB', 'EUR', 'USD', 'KZT', 'GBP'].includes(booking.currency)) throw Error('Проверьте название, дату и стоимость бронирования.');
  state.bookings.push({ ...booking, title: booking.title.trim(), id: newId() });
}
export function addAlbum(state: Workspace, tripId: string, title: string, description: string) {
  requireTrip(state, tripId);
  if (!title.trim() || title.trim().length > 100) throw Error('Название папки: от 1 до 100 символов.');
  const id = newId();
  state.albums.push({ id, tripId, title: title.trim(), description: description.trim(), createdByUserId: state.currentUserId });
  return id;
}
export function canDeletePhoto(state: Workspace, photo: Media) {
  return canView(state, photo.tripId) && (photo.uploadedByUserId === state.currentUserId || canManage(state, photo.tripId));
}
export function canDeleteAlbum(state: Workspace, album: Album) {
  return canView(state, album.tripId) && (album.createdByUserId === state.currentUserId || canManage(state, album.tripId));
}

export function upsertServerTrip(state: Workspace, serverTrip: ServerTrip) {
  for (const member of serverTrip.members) {
    const profile: User = { id: `account:${member.id}`, username: member.username, displayName: member.displayName, serverAccount: true };
    const userIndex = state.users.findIndex(item => item.id === profile.id);
    if (userIndex === -1) state.users.push(profile);
    else state.users[userIndex] = profile;
  }

  const organizer = serverTrip.members.find(member => member.role === 'ORGANIZER') ?? serverTrip.members[0];
  const ownerUserId = organizer ? `account:${organizer.id}` : state.currentUserId;
  const teamIndex = state.teams.findIndex(team => team.id === serverTrip.teamId);
  if (teamIndex === -1) state.teams.push({ id: serverTrip.teamId, ownerUserId });
  else state.teams[teamIndex] = { id: serverTrip.teamId, ownerUserId };

  state.memberships = state.memberships.filter(item => item.teamId !== serverTrip.teamId);
  for (const member of serverTrip.members) {
    state.memberships.push({ teamId: serverTrip.teamId, userId: `account:${member.id}` });
  }

  const existing = state.trips.find(item => item.id === serverTrip.id);
  const days = dayCount(serverTrip.startsOn, serverTrip.endsOn);
  const journey: Journey = {
    id: serverTrip.id,
    teamId: serverTrip.teamId,
    place: serverTrip.title,
    destination: serverTrip.destination,
    dates: dateLabel(serverTrip.startsOn, serverTrip.endsOn),
    start: serverTrip.startsOn,
    end: serverTrip.endsOn,
    duration: `${days} дней`,
    status: existing?.status ?? 'planned',
    description: serverTrip.description || '',
    notes: serverTrip.description || '',
    image: serverTrip.coverImageUrl || '',
    next: existing?.next ?? 'Новые открытия',
    nextWhen: existing?.nextWhen ?? 'Планируем вместе',
    budget: Math.round((serverTrip.budgetMinor || 0) / 100),
    members: [],
    expenses: existing?.expenses ?? [],
    bookings: existing?.bookings ?? [],
    itinerary: existing?.itinerary ?? [],
    timeZone: existing?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    serverSynced: true,
  };

  const tripIndex = state.trips.findIndex(item => item.id === serverTrip.id);
  if (tripIndex === -1) state.trips.push(journey);
  else state.trips[tripIndex] = journey;
}

export function syncServerTrips(state: Workspace, serverTrips: ServerTrip[]) {
  const incomingIds = new Set(serverTrips.map(item => item.id));
  const staleTeamIds = new Set(
    state.trips
      .filter(trip => trip.serverSynced && !incomingIds.has(trip.id))
      .map(trip => trip.teamId)
  );
  state.trips = state.trips.filter(trip => !trip.serverSynced || incomingIds.has(trip.id));
  if (staleTeamIds.size > 0) {
    state.teams = state.teams.filter(team => !staleTeamIds.has(team.id));
    state.memberships = state.memberships.filter(member => !staleTeamIds.has(member.teamId));
  }
  for (const serverTrip of serverTrips) {
    upsertServerTrip(state, serverTrip);
  }
}
