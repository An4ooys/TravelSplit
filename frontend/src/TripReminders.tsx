import { useEffect, useState, type FormEvent } from 'react';
import { createTripEvent, fetchTripEvents, type TripEvent } from './api/notifications';
import type { Journey } from './workspace';

type Props = {
  trip: Pick<Journey, 'id' | 'place' | 'timeZone'>;
  username: string;
  targetId?: string;
};

export default function TripReminders({ trip, username, targetId }: Props) {
  const [events, setEvents] = useState<TripEvent[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetchTripEvents(username, controller.signal)
      .then(list => setEvents(list.filter(event => event.tripId === trip.id)))
      .catch(() => { if (!controller.signal.aborted) setMessage('События временно недоступны.'); });
    return () => controller.abort();
  }, [trip.id, username]);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title') || '').trim();
    if (!title || busy) return;
    setBusy(true);
    try {
      const created = await createTripEvent(trip.id, {
        title,
        tripTitle: trip.place,
        type: 'ITINERARY_EVENT',
        offsetMinutes: Number(data.get('minutes')),
        timeZone: trip.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      }, username);
      setEvents(previous => [...previous, created]);
      setMessage('Событие добавлено.');
      form.reset();
    } catch {
      setMessage('Не удалось добавить событие. Проверьте подключение к серверу.');
    } finally { setBusy(false); }
  }
  return <section className="trip-reminders">
    <h3>События и напоминания</h3>
    <ul>{events.map(event => <li key={event.id} tabIndex={-1} data-target-id={event.targetId} ref={element => {
      if (element && targetId === event.targetId && document.activeElement !== element) element.focus();
    }}>{event.title} · {new Date(event.eventTimeUtc).toLocaleString('ru-RU')}</li>)}</ul>
    <form className="workspace-form" onSubmit={add}>
      <label>Событие<input name="title" required maxLength={255} /></label>
      <label>Через сколько минут<input name="minutes" type="number" min="1" max="43200" defaultValue="15" required /></label>
      <button className="button button-wine" disabled={busy}>Добавить событие</button>
    </form>
    {message && <p className="workspace-note" role="status">{message}</p>}
  </section>;
}
