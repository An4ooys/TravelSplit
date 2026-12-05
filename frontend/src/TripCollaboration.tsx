import { useState, type FormEvent } from 'react';
import Dialog from './Dialog';
import { useWorkspace, updateWorkspace } from './useWorkspace';
import { addBooking, addUser, canManage, dateLabel, dayCount, initials, invite, requireTrip, respond, tripMembers, upsertServerTrip, type Journey } from './workspace';
import { createTrip, saveTripNotes } from './api/trips';

export function DemoProfile({ onClose }: { onClose: () => void }) {
  const state = useWorkspace();
  const [error, setError] = useState('');
  const user = state.users.find(user => user.id === state.currentUserId)!;
  const incoming = state.invitations.filter(item => item.inviteeUserId === user.id && item.status === 'PENDING');
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget, values = new FormData(form);
    try { updateWorkspace(draft => addUser(draft, String(values.get('name')), String(values.get('username')))); form.reset(); setError('Демо-профиль создан. Теперь его можно пригласить по username.'); }
    catch (error) { setError((error as Error).message); }
  }
  return <Dialog title="Ваша компания" onClose={onClose}>
    <p className="workspace-note">Локальный демо-режим. Переключение профиля позволяет проверить приглашения; это не авторизация. Данные доступны только в этом браузере.</p>
    <label className="workspace-field">Сейчас я<select aria-label="Демо-профиль" value={user.id} onChange={event => { try { updateWorkspace(draft => { draft.currentUserId = event.target.value; }); setError(''); } catch (error) { setError((error as Error).message); } }}>{state.users.filter(item => !item.serverAccount).map(item => <option value={item.id} key={item.id}>{item.displayName} · @{item.username}</option>)}</select></label>
    <div className="workspace-subheading"><h3>Входящие приглашения</h3><span>{incoming.length}</span></div>
    {incoming.map(item => {
      const trip = state.trips.find(trip => trip.teamId === item.teamId), by = state.users.find(user => user.id === item.inviterUserId);
      return <article className="invitation-note" key={item.id}><p className="eyebrow">ПУТЕШЕСТВОВАТЬ ВМЕСТЕ</p><h3>{trip?.place}</h3><p>{by?.displayName} · @{by?.username}</p><div className="workspace-actions"><button className="button button-outline" onClick={() => { try { updateWorkspace(draft => respond(draft, item.id, false)); setError('Приглашение отклонено.'); } catch (error) { setError((error as Error).message); } }}>Отклонить</button><button className="button button-wine" onClick={() => { try { updateWorkspace(draft => respond(draft, item.id, true)); setError('Вы присоединились к поездке.'); } catch (error) { setError((error as Error).message); } }}>Принять</button></div></article>;
    })}
    {!incoming.length && <p className="workspace-note">Новых приглашений нет.</p>}
    <details className="demo-create"><summary>Создать демо-профиль</summary><form className="workspace-form" onSubmit={create}><label>Имя<input name="name" required maxLength={40} /></label><label>Username<input name="username" required minLength={3} maxLength={30} placeholder="например, sasha" /></label><button className="button button-outline" type="submit">Создать профиль</button></form></details>
    {error && <p className="form-error" role="status">{error}</p>}
  </Dialog>;
}

export function CreateJourney({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    const title = String(values.get('place') || '').trim();
    const destination = String(values.get('destination') || '').trim();
    const startsOn = String(values.get('start') || '');
    const endsOn = String(values.get('end') || '');
    const budgetRub = Number(values.get('budget') || 0);
    const description = String(values.get('notes') || '').trim();
    if (!title || !destination || !startsOn || !endsOn || endsOn < startsOn || dayCount(startsOn, endsOn) > 366 || !Number.isFinite(budgetRub) || budgetRub < 0) {
      setError('Проверьте название, бюджет и даты поездки (до 366 дней).');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await createTrip({
        title,
        destination,
        startsOn,
        endsOn,
        currency: 'RUB',
        budgetMinor: Math.round(budgetRub * 100),
        description,
      });
      updateWorkspace(draft => upsertServerTrip(draft, created));
      onCreated(created.id);
    } catch (error) {
      setError((error as Error).message);
      setBusy(false);
    }
  }
  return <Dialog title="Новая история" onClose={onClose}><form className="workspace-form" onSubmit={event => void submit(event)}><label>Название поездки<input name="place" required maxLength={150} autoFocus placeholder="Например, выходные в Карелии" /></label><label>Куда отправляемся<input name="destination" required maxLength={255} /></label><div className="form-columns"><label>Начало<input name="start" type="date" required /></label><label>Возвращение<input name="end" type="date" required /></label></div><label>Бюджет, ₽<input name="budget" type="number" min="0" step="1" defaultValue="0" /></label><label>Идеи и заметки<textarea name="notes" rows={3} maxLength={10000} /></label><p className="workspace-note">Создадим отдельную команду поездки. Друзей можно будет пригласить по username.</p>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-wine" type="submit" disabled={busy}>{busy ? 'Создаём…' : 'Создать путешествие'}</button></form></Dialog>;
}

export function TripPeople({ trip }: { trip: Journey }) {
  const state = useWorkspace();
  const [error, setError] = useState('');
  const members = tripMembers(state, trip.id);
  const pending = state.invitations.filter(item => item.teamId === trip.teamId && item.status === 'PENDING');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget, values = new FormData(form);
    try { updateWorkspace(draft => invite(draft, trip.id, String(values.get('username')))); form.reset(); setError('Приглашение отправлено. Участник появится в команде после принятия.'); }
    catch (error) { setError((error as Error).message); }
  }
  return <div className="people-layout"><div><p className="eyebrow">ТЕ, С КЕМ ХОРОШО</p><h2>Ваша <em>компания.</em></h2><p className="trip-description">У каждого — свои впечатления.<br />История у нас общая.</p>{canManage(state, trip.id) && <form className="workspace-form invite-form" onSubmit={submit}><label>Пригласить по username<input name="username" required maxLength={30} placeholder="@ivan" list="demo-usernames" /></label><datalist id="demo-usernames">{state.users.filter(user => !members.some(member => member.username === user.username)).map(user => <option key={user.id} value={user.username}>{user.displayName}</option>)}</datalist><button className="button button-wine" type="submit">Пригласить участника</button><p className="workspace-note">Для проверки ответа переключитесь на приглашённого пользователя через круг профиля в шапке.</p>{error && <p className="form-error" role="status">{error}</p>}</form>}</div><div className="people-list">{members.map(member => <div className="person" key={member.username}><span className="person-initials">{initials(member.name)}</span><div><h3>{member.name}</h3><p>@{member.username}</p></div><span className="person-role">{member.role}</span></div>)}{pending.length > 0 && <div className="pending-invites"><p className="eyebrow">ОЖИДАЕМ ОТВЕТ</p>{pending.map(item => { const user = state.users.find(user => user.id === item.inviteeUserId); return <p key={item.id}>{user?.displayName} <span>@{user?.username}</span></p>; })}</div>}</div></div>;
}

const bookingTypes: Record<string, string> = { flight: 'Авиабилет', stay: 'Проживание', train: 'Поезд', car: 'Автомобиль', other: 'Другое' };
export function TripBookings({ trip }: { trip: Journey }) {
  const state = useWorkspace();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const list = state.bookings.filter(item => item.tripId === trip.id);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const values = new FormData(event.currentTarget);
    try { updateWorkspace(draft => addBooking(draft, { tripId: trip.id, type: String(values.get('type')), title: String(values.get('title')), date: String(values.get('date')), code: String(values.get('code') || ''), amount: Number(values.get('amount') || 0), currency: String(values.get('currency')) })); setAdding(false); setError(''); }
    catch (error) { setError((error as Error).message); }
  }
  return <div><div className="workspace-subheading"><div><p className="eyebrow">ВСЁ ПОД РУКОЙ</p><h2>Билеты и <em>бронирования.</em></h2></div><button className="button button-wine" onClick={() => { setError(''); setAdding(true); }}>Добавить бронирование</button></div><p className="workspace-note">Бронирования хранятся отдельно от фактических расходов и автоматически к ним не прибавляются.</p><div className="booking-grid">{list.map(item => <article className="booking-note" key={item.id}><div className="workspace-subheading"><span className="eyebrow">{bookingTypes[item.type] || item.type}</span><span>{new Date(item.date + 'T12:00:00').toLocaleDateString('ru-RU')}</span></div><h3>{item.title}</h3><dl><div><dt>Номер брони</dt><dd>{item.code || 'Не указан'}</dd></div><div><dt>Стоимость</dt><dd>{new Intl.NumberFormat('ru-RU', { style: 'currency', currency: item.currency }).format(item.amount)}</dd></div></dl></article>)}</div>{!list.length && <div className="workspace-empty"><span aria-hidden="true">✳</span><h3>Каждая деталь — на своём месте.</h3><p>Добавьте первый билет или бронирование жилья.</p></div>}{adding && <Dialog title="Новое бронирование" onClose={() => setAdding(false)}><form className="workspace-form" onSubmit={submit}><label>Название<input name="title" required maxLength={200} autoFocus /></label><div className="form-columns"><label>Тип<select name="type">{Object.entries(bookingTypes).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label><label>Дата<input name="date" type="date" required defaultValue={trip.start} /></label></div><label>Номер бронирования<input name="code" maxLength={80} /></label><div className="form-columns"><label>Стоимость<input name="amount" type="number" min="0" step=".01" defaultValue="0" /></label><label>Валюта<select name="currency">{['RUB', 'EUR', 'USD', 'KZT', 'GBP'].map(currency => <option key={currency}>{currency}</option>)}</select></label></div>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-wine" type="submit">Сохранить бронирование</button></form></Dialog>}</div>;
}

export function TripNotes({ trip }: { trip: Journey }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const notes = String(new FormData(event.currentTarget).get('notes') ?? '');
    setBusy(true);
    try {
      const saved = trip.serverSynced ? await saveTripNotes(trip.id, notes) : notes;
      updateWorkspace(draft => {
        const journey = requireTrip(draft, trip.id);
        journey.notes = saved;
        if (trip.serverSynced) journey.description = saved;
      });
      setMessage('Заметки сохранены.');
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <div className="notes-layout">
    <div><p className="eyebrow">ОСТАВИТЬ ВАЖНОЕ</p><h2>?????, ?????,<br /><em>?ОСТАВИТЬ ВАЖНОЕ.</em></h2>
      <p className="workspace-note">{trip.serverSynced
        ? 'Общая заметка вашей компании.'
        : 'Заметка сохраняется в этом браузере.'}</p>
    </div>
    <form className="workspace-form" onSubmit={event => void submit(event)}>
      <label>Заметки о поездке<textarea key={trip.notes} name="notes" defaultValue={trip.notes} rows={11}
        maxLength={10000} disabled={busy} onChange={() => setMessage('')} /></label>
      <button className="button button-wine" type="submit" disabled={busy}>{busy ? '??????????' : '?ОСТАВИТЬ ВАЖНОЕ?'}</button>
      {message && <p className="workspace-note" role="status">{message}</p>}
    </form>
  </div>;
}

export function TripItinerary({ trip }: { trip: Journey }) {
  const days = dayCount(trip.start, trip.end);
  return <div className="itinerary-native"><div><p className="eyebrow">РАЗВОРАЧИВАЕМ ПЛАНЫ</p><h2>В своём <em>ритме.</em></h2><p className="workspace-note">{dateLabel(trip.start, trip.end)}</p><p className="workspace-note">Это исходный план по дням. Географические остановки можно добавить на вкладке «Карта».</p></div><ol>{Array.from({ length: days }, (_, index) => { const date = new Date(trip.start + 'T12:00:00'); date.setDate(date.getDate() + index); return <li key={index}><span>{String(index + 1).padStart(2, '0')}</span><div><small>{date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</small><h3>{index === 0 ? 'Прибытие и знакомство' : index === days - 1 ? 'Дорога домой' : 'Время для открытий'}</h3></div></li>; })}</ol></div>;
}
