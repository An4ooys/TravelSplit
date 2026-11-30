const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const files = path.join(__dirname, '../travelsplit/dist');
const read = name => fs.readFileSync(path.join(files, name), 'utf8');
const journal = {
  version: 1, currentUserId: 'demo-anna',
  users: [{ id: 'demo-anna', username: 'anna', displayName: 'Анна' }],
  teams: [{ id: 'team-1', ownerUserId: 'demo-anna' }],
  memberships: [{ teamId: 'team-1', userId: 'demo-anna' }],
  trips: [{ id: 'altai', teamId: 'team-1', place: 'Алтай', destination: 'Россия', budget: 200, expenses: [{ amount: 80 }] }],
  places: [{ id: 'place-1', name: 'Бийск' }],
  routeStops: { 'trip:altai': [{ id: 'stop-1' }] }, favorites: ['trip:altai'],
  media: [{ id: 'photo-1', tripId: 'altai' }], albums: [], bookings: [], invitations: [],
};
const storage = new Map([['travelsplit-react-workspace-v1', JSON.stringify(journal)]]);
const context = vm.createContext({
  localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  demoUserId: 'demo-anna', selectedAlbumId: null, slide: 1, lang: 'ru',
  Store: { key: 'travelsplit-v1', save: data => { storage.set('travelsplit-v1', JSON.stringify(data)); return true; }, setPref() {} },
  render() {}, closeModal() {}, persist() {},
});
vm.runInContext(read('integration.js'), context);
const source = { profile: 'Анна' };
const migrated = context.TravelSplitMargo.migrate(source);
assert.equal(migrated.trips[0].name, 'Алтай');
assert.equal(migrated.trips[0].expenses[0].amount, 80);
assert.equal(migrated.memberships[0].role, 'OWNER');
assert.equal(migrated.media[0].storageKey, 'photo-1');
assert.equal(migrated.atlasRoutePoints.altai[0].id, 'stop-1');
assert.equal(context.TravelSplitMargo.migrate(source), source, 'Existing Margo state takes precedence');
assert.equal(storage.get('travelsplit-react-workspace-v1'), JSON.stringify(journal));

const listeners = new Map();
const self = {
  location: { origin: 'http://localhost' }, registration: { scope: 'http://localhost/' },
  addEventListener: (name, listener) => listeners.set(name, listener),
};
vm.runInNewContext(read('sw.js'), { self, URL });
for (const url of ['/api/auth/me', '/api/me/notifications', '/api/me/notifications/stream']) {
  const path = new URL(url, self.location.origin);
  listeners.get('fetch')({
    request: { method: 'GET', url: path.href, mode: 'navigate' },
    respondWith() { assert.fail('The service worker must leave API responses uncached'); },
  });
}
console.log('PASS: Margo data migration retains trips, memberships, expenses and photo IDs; authenticated API calls bypass the offline cache.');
