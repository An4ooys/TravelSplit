// Exercise team and storage behavior, rather than mirroring component markup.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const cache = new Map();
function load(file, overrides = {}) {
  if (cache.has(file)) return cache.get(file);
  const module = { exports: {} };
  cache.set(file, module.exports);
  const javascript = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const localRequire = name => name in overrides ? overrides[name] : name.startsWith('.') ? load(path.resolve(path.dirname(file), name + '.ts'), overrides) : require(name);
  const context = { module, exports: module.exports, require: localRequire, structuredClone, crypto: globalThis.crypto, console, ...overrides.globals };
  vm.runInNewContext(javascript, context, { filename: file });
  return module.exports;
}
const src = path.resolve(__dirname, '../src');
const domain = load(path.join(src, 'workspace.ts'));
let passed = 0;
function check(name, test) { test(); passed++; console.log('PASS ' + name); }
check('Margo preserves separate themes and restores the native style after preview', () => {
  const storage = new Map();
  const settings = load(path.join(src, 'margoAppearance.ts'), {
    globals: { localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) } },
  });
  const { contrast } = load(path.join(src, 'colors.ts'));
  const styles = new Map();
  const root = { dataset: {}, style: {
    setProperty: (name, value) => styles.set(name, value),
    removeProperty: name => styles.delete(name),
  } };
  const draft = {
    ...settings.defaults,
    mobileBackground: settings.mobileBackgroundGroups[0].ids[0],
    palettes: { light: settings.presets[1].light, dark: { ...settings.presets[2].dark, text: '#251d18' } },
  };
  settings.applyMargoAppearance(root, draft, 'dark');
  assert.equal(styles.get('--bg'), '#251d18');
  assert.equal(root.dataset.margoBackdrop, 'forest');
  assert.equal(root.dataset.margoMobileBackdrop, 'on');
  assert.equal(styles.get('--margo-mobile-artwork'), settings.mobileBackgroundArtwork(draft.mobileBackground));
  assert.ok(settings.mobileBackgroundGroups.flatMap(group => group.ids).every(id =>
    fs.existsSync(path.resolve(__dirname, '../public/environments/mobile', id + '.webp'))));
  assert.ok(contrast(styles.get('--ink'), styles.get('--bg')) >= 4.5);
  settings.applyMargoAppearance(root, settings.defaults, 'light');
  assert.equal(root.dataset.theme, 'light');
  assert.equal(styles.has('--bg'), false);
  assert.equal(root.dataset.margoMobileBackdrop, undefined);
  assert.equal(styles.has('--margo-mobile-artwork'), false);
  assert.equal(settings.saveMargoAppearance(draft), true);
  const saved = settings.loadMargoAppearance();
  assert.equal(saved.mobileBackground, draft.mobileBackground);
  assert.equal(saved.palettes.light.background, settings.presets[1].light.background);
  assert.equal(saved.palettes.dark.navigation, settings.presets[2].dark.navigation);
  settings.saveCompactSidebar(true);
  assert.equal(settings.loadCompactSidebar(), true);
});
check('editorial journeys and participant bookings/places use one dataset', () => {
  const state = domain.createWorkspace();
  for (const id of ['altai', 'norway', 'switzerland', 'italy', 'japan']) assert.ok(state.trips.some(trip => trip.id === id));
  assert.ok(state.bookings.every(booking => state.trips.some(trip => trip.id === booking.tripId)));
  assert.equal(state.places.length, 6);
});
check('normalized invitation waits for recipient consent and blocks duplicates', () => {
  const state = domain.createWorkspace();
  assert.equal(domain.canView(state, 'altai', 'demo-ivan'), false);
  domain.invite(state, 'altai', ' @IVAN ');
  assert.equal(domain.canView(state, 'altai', 'demo-ivan'), false);
  assert.throws(() => domain.invite(state, 'altai', 'ivan'), /уже отправлено/);
  assert.throws(() => domain.invite(state, 'altai', 'anna'), /уже участвует/);
  assert.throws(() => domain.invite(state, 'altai', 'unknown'), /не найден/);
});
check('only recipient responds; accepting adds one membership across several teams', () => {
  const state = domain.createWorkspace();
  domain.invite(state, 'altai', 'ivan');
  const invitation = state.invitations[0];
  state.currentUserId = 'demo-maria';
  assert.throws(() => domain.respond(state, invitation.id, true), /недоступно/);
  state.currentUserId = 'demo-ivan';
  assert.ok(domain.canView(state, 'italy'));
  domain.respond(state, invitation.id, true);
  assert.ok(domain.canView(state, 'altai'));
  assert.ok(domain.canView(state, 'italy'));
  const count = state.memberships.length;
  assert.throws(() => domain.respond(state, invitation.id, true), /обработано/);
  assert.equal(state.memberships.length, count);
  assert.throws(() => domain.invite(state, 'altai', 'dmitry'), /организатор/);
});
check('declining never grants access and usernames remain unique', () => {
  const state = domain.createWorkspace();
  domain.addUser(state, 'Саша', '@SaSha');
  assert.throws(() => domain.addUser(state, 'Саша 2', 'SASHA'), /уже занят/);
  domain.invite(state, 'altai', 'sasha');
  state.currentUserId = state.users.find(user => user.username === 'sasha').id;
  domain.respond(state, state.invitations[0].id, false);
  assert.equal(domain.canView(state, 'altai'), false);
  assert.equal(state.invitations[0].status, 'DECLINED');
});
check('new journey has its own owner/team and validates dates and budget', () => {
  const state = domain.createWorkspace();
  const values = { place: 'Карелия', destination: 'Россия', start: '2027-05-01', end: '2027-05-03', notes: 'У озера', budget: 30000 };
  const id = domain.addJourney(state, values);
  assert.ok(domain.canManage(state, id));
  assert.equal(domain.tripMembers(state, id).length, 1);
  assert.equal(domain.canView(state, id, 'demo-ivan'), false);
  assert.throws(() => domain.addJourney(state, { ...values, end: '2027-04-30' }));
  assert.throws(() => domain.addJourney(state, { ...values, budget: -1 }));
});
check('booking access and currency costs are independent from expenses', () => {
  const state = domain.createWorkspace(), expenses = state.trips.find(trip => trip.id === 'altai').expenses.length;
  const booking = { tripId: 'altai', type: 'stay', title: 'Тестовый домик', date: '2027-06-14', code: 'TEST', amount: 100, currency: 'EUR' };
  domain.addBooking(state, booking);
  assert.equal(state.trips.find(trip => trip.id === 'altai').expenses.length, expenses);
  assert.throws(() => domain.addBooking(state, { ...booking, amount: -1 }));
  state.currentUserId = 'demo-ivan';
  assert.throws(() => domain.addBooking(state, booking), /недоступна/);
});
check('shared album access and creator/owner deletion permissions', () => {
  const state = domain.createWorkspace();
  state.currentUserId = 'demo-maria';
  const id = domain.addAlbum(state, 'altai', 'Рассветы', 'Наши кадры');
  const album = state.albums.find(album => album.id === id);
  assert.ok(domain.canDeleteAlbum(state, album));
  const photo = { tripId: 'altai', uploadedByUserId: 'demo-maria' };
  assert.ok(domain.canDeletePhoto(state, photo));
  state.currentUserId = 'demo-dmitry';
  assert.ok(domain.canView(state, 'altai'));
  assert.equal(domain.canDeleteAlbum(state, album), false);
  assert.equal(domain.canDeletePhoto(state, photo), false);
  state.currentUserId = 'demo-anna';
  assert.ok(domain.canDeleteAlbum(state, album));
  state.currentUserId = 'demo-ivan';
  assert.throws(() => domain.addAlbum(state, 'altai', 'Чужая папка', ''), /недоступна/);
});
check('failed browser persistence leaves the published state unchanged', () => {
  let fail = false;
  const stored = new Map();
  const storage = { getItem: key => stored.get(key) || null, setItem: (key, value) => { if (fail) throw Error('QuotaExceeded'); stored.set(key, value); } };
  const store = load(path.join(src, 'useWorkspace.ts'), { react: { useSyncExternalStore: (_subscribe, snapshot) => snapshot() }, globals: { localStorage: storage, window: { addEventListener() {} } } });
  const before = store.getWorkspace();
  fail = true;
  assert.throws(() => store.updateWorkspace(draft => { draft.currentUserId = 'demo-ivan'; }), /сохранить/);
  assert.equal(store.getWorkspace(), before);
  fail = false;
  store.updateWorkspace(draft => { draft.currentUserId = 'demo-ivan'; });
  assert.equal(store.getWorkspace().currentUserId, 'demo-ivan');
  assert.equal(JSON.parse(stored.get(store.WORKSPACE_KEY)).currentUserId, 'demo-ivan');
});
console.log(`${passed} integration checks passed.`);
