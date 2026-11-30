import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { participantRoutes } from './participantData';
import { useWorkspace, updateWorkspace } from './useWorkspace';
import { newId, requireTrip, type Place, type Stop } from './workspace';
import { loadLeaflet, type Leaflet, type MapInstance, type MapLayer, type LatLng } from './leaflet';
import Dialog from './Dialog';

const countryNames: Record<string, string> = { RUS: 'Russia', ITA: 'Italy', JPN: 'Japan', GEO: 'Georgia', TUR: 'Turkey', NOR: 'Norway', CHE: 'Switzerland' };
const countryLabels: Record<string, string> = { RUS: 'Россия', ITA: 'Италия', JPN: 'Япония', GEO: 'Грузия', TUR: 'Турция', NOR: 'Норвегия', CHE: 'Швейцария' };
export const routes = participantRoutes.map(route => ({ id: route.id, name: route.name.ru, location: route.location.ru, description: route.description.ru, points: route.points.map((point, index) => ({ id: `${route.id}-${index}`, lat: point.lat, lon: point.lon, name: point.name.ru, notes: point.notes.ru })) }));
type Layer = 'diagram' | 'satellite' | 'terrain';
function distance(points: Stop[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], rad = Math.PI / 180;
    const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
    total += 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - Math.min(1, h)));
  }
  return total.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
}
function MapCanvas({ points, selected, onSelect, onPick, layer, world, places, fitKey }: { points: Stop[]; selected: string; onSelect: (id: string) => void; onPick: (point: LatLng) => void; layer: Layer; world: boolean; places: Place[]; fitKey: string }) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<MapInstance | null>(null);
  const leaflet = useRef<Leaflet | null>(null);
  const callbacks = useRef({ onSelect, onPick });
  callbacks.current = { onSelect, onPick };
  const [ready, setReady] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const fit = useRef('');
  const currentPoints = useRef(points);
  currentPoints.current = points;
  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    loadLeaflet().then(L => {
      if (cancelled || !element.current) return;
      leaflet.current = L;
      const instance = L.map(element.current, { zoomControl: false, scrollWheelZoom: false, minZoom: 2, maxZoom: 17, worldCopyJump: true }).setView([27, 12], 2);
      map.current = instance;
      instance.on('click', event => callbacks.current.onPick([event.latlng.lat, event.latlng.lng]));
      observer = new ResizeObserver(() => instance.invalidateSize());
      observer.observe(element.current);
      setReady(value => value + 1); setLoading(false);
    }).catch(error => { if (!cancelled) { setError(String(error.message)); setLoading(false); } });
    return () => { cancelled = true; observer?.disconnect(); map.current?.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    if (!map.current || !leaflet.current || !ready) return;
    setError('');
    if (layer === 'diagram' || world) return;
    const source = layer === 'satellite' ? 'World_Imagery' : 'World_Topo_Map';
    const tiles = leaflet.current.tileLayer(`https://services.arcgisonline.com/ArcGIS/rest/services/${source}/MapServer/tile/{z}/{y}/{x}`, { attribution: 'Tiles © Esri — Sources: Esri, Vantor, Earthstar Geographics, GIS User Community', maxZoom: 17 }).addTo(map.current);
    tiles.on('tileerror', () => setError('Снимки недоступны. Выберите «Схема» — она работает без внешних карт.'));
    return () => tiles.remove();
  }, [layer, world, ready]);
  useEffect(() => {
    if (!map.current || !leaflet.current || !ready) return;
    const layers: MapLayer[] = [];
    let active = true;
    const controller = new AbortController();
    const L = leaflet.current;
    if (world) {
      fetch('/data/world.geojson', { signal: controller.signal }).then(response => { if (!response.ok) throw Error(); return response.json(); }).then(data => {
        if (!active || !map.current) return;
        const visited = new Set(places.map(place => countryNames[place.country] || place.country));
        layers.push(L.geoJSON(data, {
          style: feature => ({ className: visited.has(feature.properties?.name || '') ? 'world-country is-visited' : 'world-country', weight: .8, fillOpacity: 1 }),
          onEachFeature: (feature, country) => { const label = document.createElement('span'); label.textContent = feature.properties?.name || ''; country.bindTooltip(label); },
        }).addTo(map.current));
      }).catch(error => { if (active && error.name !== 'AbortError') setError('Контуры стран недоступны. Ваши отметки сохранены.'); });
    }
    if (points.length > 1 && !world) layers.push(L.polyline(points.map(point => [point.lat, point.lon] as LatLng), { color: 'currentColor', className: 'atlas-route-line', weight: 3, dashArray: '3 10' }).addTo(map.current));
    points.forEach((point, index) => {
      const marker = L.marker([point.lat, point.lon], { title: point.name, keyboard: true, icon: L.divIcon({ className: `atlas-marker ${selected === point.id ? 'is-selected' : ''}`, html: `<span>${world ? '•' : index + 1}</span>`, iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(map.current!);
      const label = document.createElement('span'); label.textContent = point.name;
      marker.bindTooltip(label).on('click', () => callbacks.current.onSelect(point.id));
      layers.push(marker);
    });
    if (fit.current !== fitKey) {
      fit.current = fitKey;
      if (world || !points.length) map.current.setView([27, 12], 2);
      else map.current.fitBounds(points.map(point => [point.lat, point.lon] as LatLng), { padding: [55, 55], maxZoom: 13 });
    }
    return () => { active = false; controller.abort(); layers.forEach(layer => layer.remove()); };
  }, [points, selected, world, places, ready, fitKey]);
  useEffect(() => {
    const point = points.find(point => point.id === selected);
    if (point && ready) map.current?.panTo([point.lat, point.lon]);
  }, [selected, ready]); // Selecting a stop keeps the map position during edits and theme changes.
  return <div className={`map-frame ${world || layer === 'diagram' ? 'is-diagram' : 'is-imagery'}`}>
    <div ref={element} className="native-map" aria-label={world ? 'Карта посещённых мест' : 'Карта маршрута'} />
    {loading && <div className="map-message" role="status">Разворачиваем карту…</div>}
    {error && <p className="map-message" role="status">{error}</p>}
    <div className="map-buttons"><button type="button" aria-label="Приблизить карту" onClick={() => map.current?.setZoom(map.current.getZoom() + 1)}>+</button><button type="button" aria-label="Отдалить карту" onClick={() => map.current?.setZoom(map.current.getZoom() - 1)}>−</button><button type="button" onClick={() => { const points = currentPoints.current; if (points.length) map.current?.fitBounds(points.map(p => [p.lat, p.lon] as LatLng), { padding: [55, 55], maxZoom: world ? 6 : 13 }); else map.current?.setView([27, 12], 2); }}>Весь {world ? 'мир' : 'маршрут'}</button><button type="button" onClick={() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => setError('Полный экран недоступен.')); else element.current?.parentElement?.requestFullscreen().catch(() => setError('Полный экран недоступен в этом браузере.')); }}>Полный экран</button></div>
  </div>;
}

export default function Atlas({ tripId }: { tripId?: string }) {
  const state = useWorkspace();
  const [mode, setMode] = useState<'routes' | 'world'>('routes');
  const [routeId, setRouteId] = useState('altai');
  const [tripRoute, setTripRoute] = useState('');
  const [selected, setSelected] = useState('');
  const [layer, setLayer] = useState<Layer>('diagram');
  const [adding, setAdding] = useState(false);
  const [coordinates, setCoordinates] = useState<LatLng | null>(null);
  const [error, setError] = useState('');
  const activeTripId = tripId || tripRoute || undefined;
  const journey = state.trips.find(item => item.id === activeTripId);
  const route = routes.find(item => item.id === (activeTripId === 'italy' ? 'coast' : activeTripId === 'altai' ? 'altai' : activeTripId ? '' : routeId));
  const key = activeTripId ? `trip:${activeTripId}` : `atlas:${routeId}`;
  const world = mode === 'world' && !tripId;
  const points = useMemo(() => world ? state.places : [...(route?.points || []), ...(state.routeStops[key] || [])], [world, route, state.places, state.routeStops, key]);
  const chosen = points.find(point => point.id === selected);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get('name') || '').trim(), lat = Number(values.get('lat')), lon = Number(values.get('lon'));
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) { setError('Укажите название и координаты: широта от −85 до 85, долгота от −180 до 180.'); return; }
    try {
      const id = newId();
      updateWorkspace(draft => {
        if (activeTripId) requireTrip(draft, activeTripId);
        const stop = { id, name, lat, lon, notes: String(values.get('notes') || '') };
        if (world) draft.places.push({ ...stop, country: String(values.get('country') || '').trim() });
        else (draft.routeStops[key] ??= []).push(stop);
      });
      setSelected(id); setCoordinates(null); setAdding(false); setError('');
    } catch (error) { setError((error as Error).message); }
  }
  return <div className="atlas-workspace">
    {!tripId && <div className="workspace-title"><div><p className="eyebrow">МЕСТА, К КОТОРЫМ ХОЧЕТСЯ ВЕРНУТЬСЯ</p><h1>Ваш <em>атлас.</em></h1><p>Собирайте открытия — по одной точке на карте.</p></div><div className="workspace-segment" role="group" aria-label="Вид атласа"><button aria-pressed={!world} onClick={() => { setMode('routes'); setSelected(''); }}>Маршруты</button><button aria-pressed={world} onClick={() => { setMode('world'); setSelected(''); }}>Карта мира</button></div></div>}
    {!tripId && !world && <><label className="workspace-field atlas-trip-select">Маршрут вашей поездки<select value={tripRoute} onChange={event => { setTripRoute(event.target.value); setSelected(''); setAdding(false); }}><option value="">Идеи путешествий · демо-маршруты</option>{state.trips.filter(trip => state.memberships.some(member => member.teamId === trip.teamId && member.userId === state.currentUserId)).map(trip => <option key={trip.id} value={trip.id}>{trip.place}</option>)}</select></label>{!tripRoute && <div className="route-options" role="group" aria-label="Демонстрационные маршруты">{routes.map(item => <button aria-pressed={routeId === item.id} key={item.id} onClick={() => { setRouteId(item.id); setSelected(''); setAdding(false); }}>{item.location}</button>)}</div>}</>}
    <div className="atlas-layout-native"><aside className="atlas-sheet">
      <p className="eyebrow">{world ? 'ВАШИ ОТМЕТКИ' : 'ИССЛЕДУЕМ ВМЕСТЕ'}</p><h2>{world ? 'Мир ближе.' : route?.name || journey?.place || 'Ваш маршрут'}</h2>
      <p className="workspace-note">{world ? 'Отмечайте города и места, которые стали частью вашей истории.' : route?.description || 'На этой карте пока нет остановок. Добавьте первую точку будущего путешествия.'}</p>
      <div className="map-facts"><div><strong>{points.length}</strong><span>{world ? 'мест на карте' : 'остановок'}</span></div>{!world && <div><strong>{distance(points)} <small>км</small></strong><span>между точками</span></div>}</div>
      <div className="stop-list">{points.map((point, index) => <button key={point.id} aria-pressed={point.id === selected} onClick={() => setSelected(point.id)}><span className="stop-index">{world ? '•' : String(index + 1).padStart(2, '0')}</span><span>{point.name}{world && <small>{countryLabels[(point as Place).country] || (point as Place).country}</small>}</span></button>)}</div>
      {chosen && <div className="selected-stop"><h3>{chosen.name}</h3><p>{chosen.notes || 'Добавьте свои впечатления об этом месте.'}</p>{(world || state.routeStops[key]?.some(point => point.id === chosen.id)) && <button className="quiet-button" onClick={() => { try { updateWorkspace(draft => { if (activeTripId) requireTrip(draft, activeTripId); if (world) draft.places = draft.places.filter(point => point.id !== chosen.id); else draft.routeStops[key] = (draft.routeStops[key] || []).filter(point => point.id !== chosen.id); }); setSelected(''); } catch (error) { setError((error as Error).message); } }}>Удалить отметку</button>}</div>}
      <button className="button button-wine" aria-pressed={adding} onClick={() => { setAdding(value => !value); setError(''); }}>{adding ? 'Отменить добавление' : world ? 'Добавить место' : 'Добавить остановку'}</button>
      {adding && <div className="map-add-hint" role="status">Нажмите на карту или <button className="quiet-button" onClick={() => setCoordinates([0, 0])}>введите координаты</button>.</div>}
      {!world && <button className="quiet-button favorite-button" aria-pressed={state.favorites.includes(key)} onClick={() => { try { updateWorkspace(draft => { draft.favorites = draft.favorites.includes(key) ? draft.favorites.filter(id => id !== key) : [...draft.favorites, key]; }); } catch (error) { setError((error as Error).message); } }}>{state.favorites.includes(key) ? '♥ Маршрут сохранён' : '♡ Сохранить маршрут'}</button>}
    </aside><div className="map-column">{!world && <div className="workspace-segment map-layers" role="group" aria-label="Слой карты">{(['diagram', 'satellite', 'terrain'] as const).map(value => <button key={value} aria-pressed={layer === value} onClick={() => setLayer(value)}>{{ diagram: 'Схема', satellite: 'Спутник', terrain: 'Рельеф' }[value]}</button>)}</div>}
      <MapCanvas points={points} selected={selected} onSelect={setSelected} onPick={point => { if (adding) setCoordinates(point); }} layer={layer} world={world} places={state.places} fitKey={world ? 'world' : key} />
      <p className="workspace-note map-footnote">{world ? 'Контуры стран: Natural Earth. Карта предназначена для личных отметок.' : 'Демонстрационная схема: пунктир соединяет точки по прямой и не является навигационным треком.'} {layer !== 'diagram' && !world && 'Снимки Esri загружаются из интернета.'}</p>
    </div></div>
    {error && !coordinates && <p className="form-error" role="alert">{error}</p>}
    {coordinates && <Dialog title={world ? 'Новое место' : 'Новая остановка'} onClose={() => { setCoordinates(null); setError(''); }}><form className="workspace-form" onSubmit={submit}><label>Название<input name="name" required maxLength={100} autoFocus /></label>{world && <label>Страна<select name="country">{Object.entries(countryLabels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}<option value="Другая страна">Другая страна</option></select></label>}<div className="form-columns"><label>Широта<input type="number" step="any" name="lat" required min={-85} max={85} defaultValue={coordinates[0].toFixed(5)} /></label><label>Долгота<input type="number" step="any" name="lon" required min={-180} max={180} defaultValue={coordinates[1].toFixed(5)} /></label></div><label>Заметка<textarea name="notes" maxLength={2000} rows={3} /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-wine" type="submit">Сохранить место</button></form></Dialog>}
  </div>;
}
