import { useEffect, useRef, useState, type FormEvent } from 'react';
import Dialog from './Dialog';
import { useWorkspace, updateWorkspace } from './useWorkspace';
import { addAlbum, canDeleteAlbum, canDeletePhoto, canView, newId, requireTrip, type Media } from './workspace';
import { putPhoto, readPhoto, removePhotos, validatePhoto } from './photoStorage';

function PhotoImage({ photo }: { photo: Media }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let active = true, objectUrl = '';
    readPhoto(photo.id).then(blob => { if (active && blob) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); } }).catch(() => {});
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [photo.id]);
  return url ? <img src={url} alt={photo.originalName} /> : <span className="missing-photo">Файл недоступен в этом браузере</span>;
}

export default function PhotoAlbums({ tripId }: { tripId?: string }) {
  const state = useWorkspace();
  const [albumId, setAlbumId] = useState<string | null>(null);
  const [create, setCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [tripFilter, setTripFilter] = useState('all');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<'photo' | 'album' | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const visibleTrips = state.trips.filter(trip => canView(state, trip.id));
  const albums = state.albums.filter(album => canView(state, album.tripId) && (!tripId || album.tripId === tripId) && (tripFilter === 'all' || album.tripId === tripFilter) && `${album.title} ${album.description}`.toLowerCase().includes(search.toLowerCase()));
  const album = state.albums.find(item => item.id === albumId && canView(state, item.tripId));
  const photos = state.media.filter(item => item.albumId === album?.id);
  const photo = photos.find(item => item.id === selectedPhoto);
  const currentUser = useRef(state.currentUserId);
  currentUser.current = state.currentUserId;
  function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const values = new FormData(event.currentTarget);
    try { let id = ''; updateWorkspace(draft => { id = addAlbum(draft, tripId || String(values.get('tripId')), String(values.get('title')), String(values.get('description') || '')); }); setAlbumId(id); setCreate(false); setError(''); }
    catch (error) { setError((error as Error).message); }
  }
  async function uploadFiles(files: File[]) {
    if (!album || busyRef.current || !files.length) return;
    busyRef.current = true; setBusy(true); setError('');
    const uploader = state.currentUserId;
    let added = 0; const failures: string[] = [];
    for (const file of files) {
      const id = newId(); let stored = false;
      try {
        await validatePhoto(file);
        if (currentUser.current !== uploader) throw Error('Профиль изменён. Повторите загрузку от выбранного участника.');
        await putPhoto(id, file); stored = true;
        updateWorkspace(draft => {
          if (draft.currentUserId !== uploader) throw Error('Профиль изменён во время загрузки.');
          requireTrip(draft, album.tripId);
          if (!draft.albums.some(item => item.id === album.id)) throw Error('Папка уже удалена.');
          draft.media.push({ id, tripId: album.tripId, albumId: album.id, uploadedByUserId: uploader, originalName: file.name });
        });
        added++;
      } catch (error) { if (stored) await removePhotos([id]).catch(() => {}); failures.push((error as Error).message); }
    }
    busyRef.current = false; setBusy(false);
    setError([added ? `Добавлено фотографий: ${added}.` : '', ...failures.slice(0, 3)].filter(Boolean).join(' '));
    if (upload.current) upload.current.value = '';
  }
  async function remove() {
    try {
      const ids = deleting === 'album' ? photos.map(photo => photo.id) : photo ? [photo.id] : [];
      // Save metadata first. If storage is full, retain both files and metadata.
      updateWorkspace(draft => {
        if (deleting === 'album' && album) {
          const target = draft.albums.find(item => item.id === album.id);
          if (!target || !canDeleteAlbum(draft, target)) throw Error('Удалить папку может её создатель или организатор.');
          draft.media = draft.media.filter(item => item.albumId !== album.id);
          draft.albums = draft.albums.filter(item => item.id !== album.id);
        } else if (photo) {
          const target = draft.media.find(item => item.id === photo.id);
          if (!target || !canDeletePhoto(draft, target)) throw Error('Удалить фото может автор или организатор.');
          draft.media = draft.media.filter(item => item.id !== photo.id);
        }
      });
      await removePhotos(ids);
      if (deleting === 'album') setAlbumId(null);
      setSelectedPhoto(null); setDeleting(null); setError('');
    } catch (error) { setError((error as Error).message || 'Не удалось удалить файлы из хранилища браузера.'); }
  }
  return <div className="photo-workspace">
    <div className="workspace-subheading"><div><p className="eyebrow">ВАШИ ОБЩИЕ ВОСПОМИНАНИЯ</p><h2>{album ? album.title : <>Вместе. <em>В каждом кадре.</em></>}</h2><p className="workspace-note">{album ? album.description : 'Собирайте фотографии в папки, чтобы возвращаться к ним всей компанией.'}</p></div>{album ? <button className="button button-outline" onClick={() => { setAlbumId(null); setError(''); }} disabled={busy}>Все папки</button> : <button className="button button-wine" onClick={() => { setError(''); setCreate(true); }} disabled={!visibleTrips.length}>Создать папку</button>}</div>
    <p className="workspace-note local-data-note">Фотографии и папки доступны участникам поездки в демо-режиме одного браузера. Синхронизации между устройствами пока нет.</p>
    {!album ? <><div className="album-toolbar"><label className="workspace-field">Поиск папки<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Название или описание" /></label>{!tripId && <label className="workspace-field">Путешествие<select value={tripFilter} onChange={event => setTripFilter(event.target.value)}><option value="all">Все поездки</option>{visibleTrips.map(trip => <option key={trip.id} value={trip.id}>{trip.place}</option>)}</select></label>}</div><div className="album-grid-native">{albums.map(item => <button className="album-card-native" key={item.id} onClick={() => { setAlbumId(item.id); setError(''); }}><span className="album-solid-cover" aria-hidden="true"><span>✳</span></span><span className="eyebrow">{state.trips.find(trip => trip.id === item.tripId)?.place}</span><strong>{item.title}</strong><span>{state.media.filter(media => media.albumId === item.id).length} фото · общая папка</span></button>)}</div>{!albums.length && <div className="workspace-empty"><span aria-hidden="true">✳</span><h3>{search ? 'Таких папок пока нет.' : 'Первый кадр — за вами.'}</h3><p>{search ? 'Попробуйте другое название.' : 'Создайте папку и добавьте фотографии поездки.'}</p></div>}</> : <><div className={`photo-drop-native ${dragging ? 'is-dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }} onDrop={event => { event.preventDefault(); setDragging(false); void uploadFiles(Array.from(event.dataTransfer.files)); }}><span aria-hidden="true">✳</span><div><h3>{busy ? 'Сохраняем воспоминания…' : 'Перетащите фотографии сюда'}</h3><p>JPG, PNG, WebP · до 10 МБ и 64 Мп на фото</p></div><button className="button button-wine" disabled={busy} onClick={() => upload.current?.click()}>Добавить фото</button><input ref={upload} type="file" hidden accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={event => { void uploadFiles(Array.from(event.target.files || [])); }} /></div><div className="photo-grid-native">{photos.map(item => <button key={item.id} className="photo-tile-native" onClick={() => setSelectedPhoto(item.id)}><PhotoImage photo={item} /><span>{item.originalName}</span></button>)}</div><p className="workspace-note">Файлы сохраняются в IndexedDB. Очистка данных сайта удаляет фотографии. Метаданные папок хранятся отдельно.</p>{canDeleteAlbum(state, album) && <button className="quiet-button" disabled={busy} onClick={() => setDeleting('album')}>Удалить папку</button>}</>}
    {error && <p className="form-error" role="status">{error}</p>}
    {create && <Dialog title="Новая папка" onClose={() => setCreate(false)}><form className="workspace-form" onSubmit={createFolder}>{!tripId && <label>Путешествие<select name="tripId" required>{visibleTrips.map(trip => <option key={trip.id} value={trip.id}>{trip.place}</option>)}</select></label>}<label>Название<input name="title" required maxLength={100} autoFocus /></label><label>Описание<textarea name="description" maxLength={2000} rows={3} /></label><p className="workspace-note">Папка будет общей для всех участников этой поездки.</p>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-wine" type="submit">Создать папку</button></form></Dialog>}
    {photo && !deleting && <Dialog title={photo.originalName} wide onClose={() => setSelectedPhoto(null)}><div className="photo-lightbox-native"><PhotoImage photo={photo} /></div><div className="workspace-actions photo-view-controls"><button className="button button-outline" aria-label="Предыдущее фото" onClick={() => setSelectedPhoto(photos[(photos.indexOf(photo) - 1 + photos.length) % photos.length].id)}>Предыдущее</button><span>{photos.indexOf(photo) + 1} / {photos.length}</span><button className="button button-outline" aria-label="Следующее фото" onClick={() => setSelectedPhoto(photos[(photos.indexOf(photo) + 1) % photos.length].id)}>Следующее</button></div><p className="workspace-note">Добавил(а): {state.users.find(user => user.id === photo.uploadedByUserId)?.displayName}</p>{canDeletePhoto(state, photo) && <button className="quiet-button" disabled={busy} onClick={() => setDeleting('photo')}>Удалить фото</button>}</Dialog>}
    {deleting && <Dialog title={deleting === 'album' ? 'Удалить папку?' : 'Удалить фотографию?'} onClose={() => setDeleting(null)}><p className="workspace-note">{deleting === 'album' ? 'Папка и её фотографии будут удалены из этого браузера.' : 'Фотография будет удалена из этого браузера.'}</p><div className="workspace-actions"><button className="button button-outline" onClick={() => setDeleting(null)}>Отмена</button><button className="button button-wine" onClick={() => { void remove(); }}>Удалить</button></div>{error && <p className="form-error" role="alert">{error}</p>}</Dialog>}
  </div>;
}
