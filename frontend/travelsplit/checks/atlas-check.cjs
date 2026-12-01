const fs=require('fs'),vm=require('vm'),assert=require('assert');
const root=require('node:path').join(__dirname,'../dist/');
const elements=new Map(),listeners=[],memory=new Map();
function element(key){if(!elements.has(key))elements.set(key,{innerHTML:'',textContent:'',value:'',content:'',open:false,dataset:{},clientWidth:900,classList:{add(){},remove(){},toggle(){}},setAttribute(){},showModal(){this.open=true},close(){this.open=false},addEventListener(type,fn){listeners.push({key,type,fn})}});return elements.get(key)}
const document={querySelector:element,querySelectorAll(){return[]},documentElement:{dataset:{}},addEventListener(type,fn,capture){listeners.push({type,fn,capture})}};
function layer(){return{addTo(map){this.map=map;return this},on(type,fn){(this.handlers??={})[type]=fn;return this},remove(){this.removed=true},bindPopup(content){this.popup=content;return this},openPopup(){return this}}}
const L={map(el,options){return{el,options,zoom:13,handlers:{},on(type,fn){this.handlers[type]=fn;return this},remove(){this.removed=true},removeLayer(l){l.remove()},fitBounds(bounds,options){this.bounds=bounds;this.fitOptions=options;return this},getZoom(){return this.zoom},setZoom(v){this.zoom=v;this.handlers.zoomend?.();return this},zoomIn(){this.setZoom(this.zoom+1)},zoomOut(){this.setZoom(this.zoom-1)},invalidateSize(){},panTo(){},panBy(){}}},tileLayer(url,options){return Object.assign(layer(),{url,options})},featureGroup(layers){return Object.assign(layer(),{layers})},polyline(points,options){return{points,options}},marker(position,options){return Object.assign(layer(),{position,options})},divIcon:options=>options,latLngBounds:p=>p,control:{scale(){return layer()}}};
const context={document,L,window:{innerWidth:1200,scrollTo(){},addEventListener(){},matchMedia(){return{matches:true}}},navigator:{},localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)},history:{replaceState(){}},location:{hash:'',protocol:'http:'},crypto:require('crypto').webcrypto,structuredClone,console,Intl,Date,Set,Map,Blob,URL,setTimeout,clearTimeout,ResizeObserver:class{observe(){}disconnect(){}},FormData:class{constructor(f){this.values=f.values}*[Symbol.iterator](){yield*Object.entries(this.values)}},fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'world.geojson','utf8'))})};
vm.createContext(context);for(const f of ['store.js','atlas.js','collaboration.js','app.js'])vm.runInContext(fs.readFileSync(root+f,'utf8'),context,{filename:f});
const run=code=>vm.runInContext(code,context);
function event(type,target){const e={target,preventDefault(){},stopImmediatePropagation(){this.stopped=true}};for(const l of [...listeners.filter(l=>l.type===type&&l.capture),...listeners.filter(l=>l.type===type&&!l.capture&&!l.key)]){l.fn(e);if(e.stopped)break}return e}
function click(dataset){event('click',{dataset,closest(selector){return selector.split(',').some(part=>{if(part==='button')return true;const match=part.match(/\[data-([^\]]+)\]/);if(!match)return false;const key=match[1].replace(/-([a-z])/g,(_,c)=>c.toUpperCase());return this.dataset[key]!==undefined})?this:null}})}
assert(elements.get('#main').innerHTML.includes('Ваши поездки'));
assert(elements.get('#main').innerHTML.includes('journey-card'));
run("createBooking('altai')");
const bookingForm = elements.get('#modal-body').innerHTML;
for (const type of ['flight', 'stay', 'train', 'car', 'bus', 'other']) assert(bookingForm.includes('data-booking-type="'+type+'"'));
assert(bookingForm.includes('name="rideMinutes"'));
assert(run("transferForm().includes('transfer-stopDeparture')"));
const bus = run(`collectBooking({}, { type:'bus', tripId:'altai', title:'Билет',
  departureStation:'Речной вокзал', stationAddress:'Лесная, 5', departure:'2027-06-15T09:00',
  arrival:'2027-06-15T13:00', arrivalStation:'Центральный вокзал', amount:'1000', currency:'RUB' }, 'check-bus')`);
assert.strictEqual(bus.date,'2027-06-15');
assert.strictEqual(bus.details.stationAddress,'Лесная, 5');
context.testBooking = bus;
assert(run('validateBackup({...data,bookings:[...data.bookings,testBooking]})'));
assert.strictEqual(run("safeHotelLink('javascript:alert(1)')"),'');
assert.strictEqual(run("safeHotelLink('https://hotel.example/rooms')"),'https://hotel.example/rooms');
assert(!run("bookings().includes('указанные брони демонстрационные')"));
elements.get('#modal').close();
for(const lang of ['ru','en']){run(`lang='${lang}';view='atlas';atlasMode='routes';render()`);assert(elements.get('#main').innerHTML.includes('route-explorer'));assert(run('atlasMap!==null'));assert.strictEqual(run('atlasMarkers.length'),4);assert.strictEqual(run('routeDistance()').length>0,true)}
run("lang='ru';render()");click({atlasStop:'2'});assert.strictEqual(run('atlasSelected'),2);assert(run('atlasMarkers[2].popup').includes('Выше облаков'));
click({routeControl:'favorite'});assert(run("data.atlasFavorites.includes('skye')"));assert(JSON.parse(memory.get('travelsplit-v1')).atlasFavorites.includes('skye'));
click({atlasLayer:'diagram'});assert.strictEqual(run('atlasLayer'),'diagram');assert.strictEqual(run('atlasTileLayer'),null);
click({atlasLayer:'terrain'});assert(run("atlasTileLayer.url.includes('World_Topo_Map')"));click({atlasLayer:'satellite'});assert(run("atlasTileLayer.url.includes('World_Imagery')"));
click({routeControl:'in'});assert.strictEqual(run('atlasMap.getZoom()'),14);click({routeControl:'out'});assert.strictEqual(run('atlasMap.getZoom()'),13);
click({routeControl:'add'});assert(run('atlasAdding'));run('atlasMap.handlers.click({latlng:{lat:57.63,lng:-6.28}})');assert(elements.get('#modal').open);assert(elements.get('#modal-body').innerHTML.includes('atlas-point-form'));
event('submit',{id:'atlas-point-form',dataset:{lat:'57.63',lon:'-6.28',route:'skye'},values:{name:'My picnic stop',notes:'A memory'}});assert.strictEqual(run('routePoints().length'),5);assert(run('routePoints()[4].custom'));assert.strictEqual(run('atlasSelected'),4);assert(run('validateBackup(data)'));
run('data=Store.load()');assert.strictEqual(run('routePoints().length'),5);
click({removeRouteStop:'4'});assert.strictEqual(run('routePoints().length'),4);
click({atlasRoute:'coast'});assert.strictEqual(run('atlasRouteId'),'coast');assert.strictEqual(run('atlasMarkers.length'),4);
click({atlasMode:'world'});assert(elements.get('#main').innerHTML.includes('world-map'));assert.strictEqual(run('atlasMap'),null);
click({atlasMode:'routes'});assert(run('atlasMap!==null'));run("view='home';render()");assert.strictEqual(run('atlasMap'),null);
for(const f of ['atlas.css','atlas.js','vendor/leaflet/leaflet.js','vendor/leaflet/leaflet.css'])assert(fs.statSync(root+f).size>0);
const sw=fs.readFileSync(root+'sw.js','utf8');for(const f of ['atlas.js','atlas.css','vendor/leaflet/leaflet.js','vendor/leaflet/leaflet.css'])assert(sw.includes("'"+f+"'"));
console.log('PASS: RU/EN atlas rendering; georeferenced route points; selection and popup; favorites persistence; satellite/terrain/diagram switching; zoom; map-click form; custom point creation, persistence and removal; backup validation; world mode; map lifecycle; local assets and offline cache.');
