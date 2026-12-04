import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createItineraryItem,
  deleteItineraryItem,
  fetchItinerary,
  isUuid,
  updateItineraryItem,
  type ItineraryItem,
} from './api/itinerary';
import { dateLabel, dayCount } from './workspace';

type DaySlot = {
  index: number;
  dayNumber: string;
  isoDate: string;
  label: string;
};

type FormState = {
  date: string;
  time: string;
  title: string;
  location: string;
  notes: string;
};

function buildDays(start: string, end: string): DaySlot[] {
  const total = Math.max(1, dayCount(start, end));
  return Array.from({ length: total }, (_, index) => {
    const date = new Date(`${start}T12:00:00`);
    date.setDate(date.getDate() + index);
    const isoDate = date.toISOString().slice(0, 10);
    const label = date.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      weekday: 'short',
    });
    return {
      index,
      dayNumber: String(index + 1).padStart(2, '0'),
      isoDate,
      label,
    };
  });
}

function sortItems(items: ItineraryItem[]): ItineraryItem[] {
  return [...items].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    const timeA = a.time || '99:99';
    const timeB = b.time || '99:99';
    if (timeA !== timeB) return timeA.localeCompare(timeB);
    return a.createdAt.localeCompare(b.createdAt);
  });
}

function loadLocalItems(tripId: string): ItineraryItem[] {
  try {
    const raw = localStorage.getItem(`travelsplit-local-itinerary-${tripId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalItems(tripId: string, items: ItineraryItem[]) {
  try {
    localStorage.setItem(`travelsplit-local-itinerary-${tripId}`, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export type ItineraryTrip = {
  id: string;
  start: string;
  end: string;
  serverSynced?: boolean;
};

export function TripItinerary({ trip, compact = false }: { trip: ItineraryTrip; compact?: boolean }) {
  const isServer = Boolean(trip.serverSynced || isUuid(trip.id));
  const days = useMemo(() => buildDays(trip.start, trip.end), [trip.start, trip.end]);

  const [items, setItems] = useState<ItineraryItem[]>(() => (isServer ? [] : loadLocalItems(trip.id)));
  const [loading, setLoading] = useState(isServer);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>({
    date: trip.start,
    time: '',
    title: '',
    location: '',
    notes: '',
  });

  useEffect(() => {
    setEditingId(null);
    setFormOpen(false);
    setError('');
    setForm({ date: trip.start, time: '', title: '', location: '', notes: '' });

    if (!isServer) {
      setItems(loadLocalItems(trip.id));
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetchItinerary(trip.id, controller.signal)
      .then(data => {
        setItems(sortItems(data));
        setError('');
      })
      .catch(err => {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить маршрут.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [trip.id, trip.start, isServer]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, ItineraryItem[]>();
    for (const item of items) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [items]);

  function openCreateForDay(isoDate: string) {
    setEditingId(null);
    setError('');
    setForm({ date: isoDate, time: '', title: '', location: '', notes: '' });
    setFormOpen(true);
  }

  function openEdit(item: ItineraryItem) {
    setEditingId(item.id);
    setError('');
    setForm({
      date: item.date,
      time: item.time || '',
      title: item.title,
      location: item.location || '',
      notes: item.notes || '',
    });
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setError('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const title = form.title.trim();
    if (!title) {
      setError('Укажите название остановки.');
      return;
    }
    if (!form.date || form.date < trip.start || form.date > trip.end) {
      setError(`Дата остановки должна входить в даты поездки (${trip.start} — ${trip.end}).`);
      return;
    }

    setSaving(true);
    try {
      if (isServer) {
        if (editingId) {
          const updated = await updateItineraryItem(trip.id, editingId, {
            date: form.date,
            time: form.time ? form.time : undefined,
            clearTime: !form.time,
            title,
            location: form.location.trim(),
            notes: form.notes.trim(),
          });
          setItems(prev => sortItems(prev.map(item => (item.id === updated.id ? updated : item))));
        } else {
          const created = await createItineraryItem(trip.id, {
            date: form.date,
            time: form.time || null,
            title,
            location: form.location.trim() || null,
            notes: form.notes.trim() || null,
          });
          setItems(prev => sortItems([...prev, created]));
        }
      } else {
        let next: ItineraryItem[];
        if (editingId) {
          next = sortItems(
            items.map(item =>
              item.id === editingId
                ? {
                    ...item,
                    date: form.date,
                    time: form.time || null,
                    title,
                    location: form.location.trim() || null,
                    notes: form.notes.trim() || null,
                  }
                : item
            )
          );
        } else {
          const created: ItineraryItem = {
            id: crypto.randomUUID(),
            tripId: trip.id,
            date: form.date,
            time: form.time || null,
            title,
            location: form.location.trim() || null,
            notes: form.notes.trim() || null,
            sortOrder: items.filter(i => i.date === form.date).length,
            createdAt: new Date().toISOString(),
          };
          next = sortItems([...items, created]);
        }
        setItems(next);
        saveLocalItems(trip.id, next);
      }
      closeForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить остановку.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(itemId: string) {
    setError('');
    setSaving(true);
    try {
      if (isServer) {
        await deleteItineraryItem(trip.id, itemId);
      }
      setItems(prev => {
        const next = prev.filter(item => item.id !== itemId);
        if (!isServer) saveLocalItems(trip.id, next);
        return next;
      });
      if (editingId === itemId) closeForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить остановку.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={compact ? 'itinerary-native is-compact' : 'itinerary-native'}>
      <div className="itinerary-sidebar">
        <p className="eyebrow">РАЗВОРАЧИВАЕМ ПЛАНЫ</p>
        <h2>
          В своём <em>ритме.</em>
        </h2>
        <p className="workspace-note">{dateLabel(trip.start, trip.end)}</p>
        <p className="workspace-note">
          {items.length > 0
            ? `Запланировано остановок: ${items.length}.`
            : 'Добавьте первую остановку в любой день поездки.'}
          {!isServer && ' (Демо-поездка: сохраняется локально в браузере.)'}
        </p>

        {!formOpen && (
          <button
            type="button"
            className="button button-wine itinerary-add-main"
            onClick={() => openCreateForDay(trip.start)}
          >
            + Добавить остановку
          </button>
        )}

        {formOpen && (
          <form className="workspace-form itinerary-form" onSubmit={handleSubmit}>
            <div className="itinerary-form-header">
              <strong>{editingId ? 'Редактировать остановку' : 'Новая остановка'}</strong>
              <button type="button" className="quiet-button" onClick={closeForm}>
                Отмена
              </button>
            </div>

            <div className="form-columns">
              <label>
                Дата
                <input
                  type="date"
                  name="date"
                  min={trip.start}
                  max={trip.end}
                  value={form.date}
                  onChange={e => setForm(prev => ({ ...prev, date: e.target.value }))}
                  required
                />
              </label>
              <label>
                Время
                <input
                  type="time"
                  name="time"
                  value={form.time}
                  onChange={e => setForm(prev => ({ ...prev, time: e.target.value }))}
                />
              </label>
            </div>

            <label>
              Название остановки
              <input
                type="text"
                name="title"
                placeholder="Например, Тропа к Мультинским озёрам"
                maxLength={200}
                value={form.title}
                onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                required
                autoFocus
              />
            </label>

            <label>
              Местоположение
              <input
                type="text"
                name="location"
                placeholder="Район, адрес или точка сбора"
                maxLength={255}
                value={form.location}
                onChange={e => setForm(prev => ({ ...prev, location: e.target.value }))}
              />
            </label>

            <label>
              Заметка
              <textarea
                name="notes"
                rows={2}
                maxLength={5000}
                placeholder="Что взять с собой или на что обратить внимание"
                value={form.notes}
                onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button className="button button-wine" type="submit" disabled={saving}>
              {saving ? 'Сохраняем...' : editingId ? 'Сохранить изменения' : 'Добавить в маршрут'}
            </button>
          </form>
        )}

        {!formOpen && error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="itinerary-days">
        {loading && <p className="workspace-note">Загружаем маршрут...</p>}
        <ol>
          {days.map(day => {
            const dayItems = itemsByDate.get(day.isoDate) ?? [];
            return (
              <li key={day.isoDate} className="itinerary-day-row">
                <div className="itinerary-day-head">
                  <div className="itinerary-day-title">
                    <span className="itinerary-day-num">{day.dayNumber}</span>
                    <div>
                      <small>{day.label}</small>
                      <h3>
                        {day.index === 0
                          ? 'Прибытие и старт'
                          : day.index === days.length - 1
                            ? 'Дорога домой'
                            : `День ${day.index + 1}`}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="quiet-button itinerary-day-add"
                    onClick={() => openCreateForDay(day.isoDate)}
                    aria-label={`Добавить остановку на ${day.label}`}
                  >
                    + Остановка
                  </button>
                </div>

                {dayItems.length > 0 ? (
                  <div className="itinerary-stops">
                    {dayItems.map(item => (
                      <article
                        key={item.id}
                        className="itinerary-stop-card"
                        data-target-id={item.id}
                      >
                        <div className="itinerary-stop-main">
                          <div className="itinerary-stop-meta">
                            {item.time && <span className="itinerary-stop-time">{item.time}</span>}
                            <strong>{item.title}</strong>
                          </div>
                          {item.location && (
                            <p className="itinerary-stop-location">{item.location}</p>
                          )}
                          {item.notes && <p className="itinerary-stop-notes">{item.notes}</p>}
                        </div>
                        <div className="itinerary-stop-actions">
                          <button
                            type="button"
                            className="quiet-button"
                            onClick={() => openEdit(item)}
                            disabled={saving}
                          >
                            Изменить
                          </button>
                          <button
                            type="button"
                            className="quiet-button"
                            onClick={() => handleDelete(item.id)}
                            disabled={saving}
                          >
                            Удалить
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="itinerary-empty-day">Остановок пока нет.</p>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
