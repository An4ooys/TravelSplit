// Small typed boundary around the Leaflet 1.9.4 distribution already bundled by the participant.
export type LatLng = [number, number];
export type MapEvent = { latlng: { lat: number; lng: number } };
export interface MapLayer {
  addTo(map: MapInstance): MapLayer;
  remove(): void;
  on(event: string, handler: (event: MapEvent) => void): MapLayer;
  bindTooltip(content: HTMLElement): MapLayer;
}
export interface MapInstance {
  on(event: string, handler: (event: MapEvent) => void): MapInstance;
  setView(center: LatLng, zoom: number): MapInstance;
  fitBounds(points: LatLng[], options?: Record<string, unknown>): MapInstance;
  panTo(center: LatLng): MapInstance;
  getZoom(): number;
  setZoom(zoom: number): MapInstance;
  invalidateSize(): void;
  remove(): void;
}
type Feature = { properties?: { name?: string } };
export interface Leaflet {
  map(element: HTMLElement, options: Record<string, unknown>): MapInstance;
  tileLayer(url: string, options: Record<string, unknown>): MapLayer;
  polyline(points: LatLng[], options: Record<string, unknown>): MapLayer;
  marker(point: LatLng, options: Record<string, unknown>): MapLayer;
  divIcon(options: Record<string, unknown>): unknown;
  geoJSON(data: unknown, options: { style: (feature: Feature) => Record<string, unknown>; onEachFeature: (feature: Feature, layer: MapLayer) => void }): MapLayer;
}
declare global { interface Window { L?: Leaflet } }
let pending: Promise<Leaflet> | undefined;
export function loadLeaflet(): Promise<Leaflet> {
  if (window.L) return Promise.resolve(window.L);
  if (pending) return pending;
  pending = new Promise<Leaflet>((resolve, reject) => {
    if (!document.querySelector('[data-travel-map-style]')) {
      const style = document.createElement('link');
      style.rel = 'stylesheet'; style.href = '/vendor/leaflet/leaflet.css'; style.dataset.travelMapStyle = '';
      document.head.append(style);
    }
    const script = document.createElement('script');
    script.src = '/vendor/leaflet/leaflet.js';
    script.onload = () => { if (window.L) resolve(window.L); else { script.remove(); reject(Error('Leaflet недоступен.')); } };
    script.onerror = () => { script.remove(); reject(Error('Не удалось загрузить карту. Обновите страницу.')); };
    document.head.append(script);
  }).catch(error => { pending = undefined; throw error; });
  return pending;
}
