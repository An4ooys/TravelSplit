'use strict';
const icons={home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',trip:'<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 7V3h6v4M8 7v14M16 7v14"/>',booking:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8m-8 4 2 2 5-4"/>',map:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/>',plus:'<path d="M12 5v14M5 12h14"/>',pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',chevron:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',flight:'<path d="m3 13 7-2 1-7 2-1 1 8 7 3v2l-7-1-1 6-2-1-1-6-7 1z"/>',stay:'<path d="M3 20V9m18 11V9M3 15h18M7 15v-5h5v5m0-4h7v4M3 20v-5m18 5v-5"/>',train:'<rect x="6" y="3" width="12" height="15" rx="3"/><path d="M6 10h12M9 21l2-3m4 3-2-3M9 14h1m4 0h1"/>',car:'<path d="m4 10 2-6h12l2 6v9H4zM4 11h16M7 15h2m6 0h2M7 19v2m10-2v2"/>',check:'<path d="m5 12 4 4L19 6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',heart:'<path d="M20 5c-3-3-7-1-8 1-1-2-5-4-8-1-4 4 2 10 8 15 6-5 12-11 8-15z"/>'};
const icon=n=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[n]||icons.trip}</svg>`;
const copy={ru:{home:'Главная',trips:'Мои поездки',bookings:'Брони',atlas:'Мой атлас',personal:'Ваш личный атлас путешествий',hero:'Весь мир.<br>Ваша <em>компания.</em>',welcome:'С возвращением,',intro:'Маршруты, общие планы и маленькие открытия.<br>Всё, что делает поездку вашей.',open:'Открыть путешествие',moments:'Больше моментов.<br>Меньше суеты.',allTrips:'Все поездки',next:'Следующая глава',countries:'Открыто стран',cities:'Городов в памяти',journeys:'Путешествия',days:'Дней в пути',everything:'Всё для новых историй',yourSpace:'Ваше пространство',tripSub:'Маршруты, даты и воспоминания',bookingSub:'Билеты и места, где вас ждут',atlasSub:'Мир, который стал чуть ближе',upcoming:'В предвкушении',upcomingTitle:'Впереди — самое интересное',create:'Создать поездку',planned:'В планах',completed:'Воспоминания',all:'Все',search:'Найти путешествие',banner:'Оставляйте следы.<br>Собирайте воспоминания.',bannerSub:'Каждый новый город — ещё одна ваша история.<br>Отметьте места, в которые хочется вернуться.',explore:'Открыть мой атлас',tripsTitle:'Ваши маленькие<br><em>большие приключения.</em>',tripsIntro:'От первого «а давай» до последней фотографии.',newChapter:'Новая глава',newChapterSub:'Куда отправимся в этот раз?',noTrips:'Пока здесь тихо. Самое время придумать путешествие.',noResults:'Ничего не найдено. Попробуйте другой запрос.',bookingTitle:'Меньше забот.<br><em>Больше предвкушения.</em>',addBooking:'Добавить бронь',details:'Детали',flight:'Авиабилет',stay:'Проживание',train:'Поезд',car:'Автомобиль',other:'Другое',saved:'Сохранено',bookingCode:'Номер бронирования',cost:'Стоимость',date:'Дата',atlasEyebrow:'География ваших воспоминаний',atlasTitle:'Мир становится<br><em>вашим.</em>',atlasIntro:'Места, в которых осталась частичка вас.',visited:'Здесь я был(а)',myPlaces:'Мои открытия',addPlace:'Отметить место',mapHint:'Нажмите на страну или город. Масштабируйте кнопками и перетаскивайте карту.',mapLabel:'Карта посещённых стран и городов',reset:'Сброс',mapError:'Не удалось загрузить карту. Обновите страницу.',title:'Название поездки',country:'Страна',start:'Начало',end:'Окончание',notes:'Заметки',cancel:'Отмена',save:'Сохранить',tripName:'Например, неделя в горах',countryPlaceholder:'Куда отправляемся?',notesPlaceholder:'Идеи, планы и то, что важно не забыть…',tripCreated:'Новая история началась. Поездка создана!',invalidDates:'Дата окончания должна быть не раньше даты начала.',status:'Статус',cover:'Обложка',mountains:'Горы',forest:'Лес',italy:'Побережье',japan:'Япония',trip:'Поездка',type:'Тип брони',bookingName:'Название / маршрут',bookingPlaceholder:'Например, Москва — Тбилиси',optional:'Необязательно',currency:'Валюта',bookingSaved:'Бронь добавлена',emptyBookings:'Пока нет броней. Добавьте билет или проживание.',delete:'Удалить',confirmDelete:'Подтвердить удаление',deleteTripWarning:'Поездка и связанные с ней брони будут удалены с этого устройства.',deleted:'Удалено',route:'План',tripBookings:'Брони',tripNotes:'Заметки',day:'День',arrival:'Прибытие и знакомство с местом',exploration:'Время для собственных открытий',returnHome:'Дорога домой',planHint:'Черновой план. Сохраните свой маршрут во вкладке «Заметки».',noNotes:'Добавьте свои идеи и планы.',saveNotes:'Сохранить заметки',noBookingTrip:'Для этой поездки ещё нет броней.',city:'Город',cityEn:'Название города на английском',latitude:'Широта',longitude:'Долгота',coordinatesHint:'Координаты нужны для точной отметки. Широта: от −90 до 90, долгота: от −180 до 180. Удобно скопировать их из карт.',quickCity:'Выбрать известный город',customCity:'Другое место',placeSaved:'Место добавлено в ваш атлас',duplicate:'Этот город уже отмечен.',visitedCountry:'Посещённая страна',unvisitedCountry:'Ещё впереди',profile:'Ваш профиль',profileName:'Как к вам обращаться?',profileSaved:'Профиль обновлён',deviceData:'Данные хранятся в этом браузере. Чтобы перенести их на другое устройство, сохраните резервную копию.',export:'Скачать данные',import:'Восстановить из файла',importSuccess:'Данные восстановлены',importError:'Не удалось прочитать файл travelsplit.',storageError:'Браузер не сохранил данные. Скачайте резервную копию в профиле.',chooseTrip:'Выберите поездку',emptyTripBooking:'Сначала создайте поездку.',removePlace:'Убрать отметку',viewTrip:'Открыть поездку',install:'Установить приложение',installHint:'На iPhone: «Поделиться» → «На экран Домой». На Android и ПК: «Установить приложение» в меню браузера.',backup:'Резервная копия',close:'Закрыть',appReady:'Личный атлас, который всегда с вами.'},en:{home:'Home',trips:'My trips',bookings:'Bookings',atlas:'My atlas',personal:'Your personal travel atlas',hero:'The whole world.<br>Your <em>company.</em>',welcome:'Welcome back,',intro:'Routes, shared plans and little discoveries.<br>Everything that makes a journey yours.',open:'Open the journey',moments:'More moments.<br>Less rush.',allTrips:'All trips',next:'The next chapter',countries:'Countries explored',cities:'Cities remembered',journeys:'Journeys',days:'Days on the road',everything:'Room for new stories',yourSpace:'Your space',tripSub:'Routes, dates and memories',bookingSub:'Tickets and places waiting for you',atlasSub:'The world, a little closer',upcoming:'Looking forward',upcomingTitle:'The best is still ahead',create:'Create a trip',planned:'Planned',completed:'Memories',all:'All',search:'Find a journey',banner:'Leave footprints.<br>Collect memories.',bannerSub:'Every new city is another story.<br>Mark the places you would love to return to.',explore:'Explore my atlas',tripsTitle:'Your little<br><em>grand adventures.</em>',tripsIntro:'From the first “what if” to the very last photo.',newChapter:'A new chapter',newChapterSub:'Where shall we go next?',noTrips:'It is quiet here. Time to dream up a journey.',noResults:'No journeys found. Try another search.',bookingTitle:'Less to worry about.<br><em>More to look forward to.</em>',addBooking:'Add a booking',details:'Details',flight:'Flight',stay:'Stay',train:'Train',car:'Car rental',other:'Other',saved:'Saved',bookingCode:'Booking reference',cost:'Price',date:'Date',atlasEyebrow:'The geography of your memories',atlasTitle:'Make the world<br><em>your own.</em>',atlasIntro:'Places where you left a little piece of yourself.',visited:'I have been here',myPlaces:'My discoveries',addPlace:'Mark a place',mapHint:'Select a country or city. Use the controls to zoom and drag the map to move.',mapLabel:'Map of visited countries and cities',reset:'Reset',mapError:'Could not load the map. Refresh this page.',title:'Trip name',country:'Country',start:'Start date',end:'End date',notes:'Notes',cancel:'Cancel',save:'Save',tripName:'For example, a week in the mountains',countryPlaceholder:'Where are we going?',notesPlaceholder:'Ideas, plans and things to remember…',tripCreated:'A new story begins. Your trip is ready!',invalidDates:'The end date must not be before the start date.',status:'Status',cover:'Cover',mountains:'Mountains',forest:'Forest',italy:'Coast',japan:'Japan',trip:'Trip',type:'Booking type',bookingName:'Name / route',bookingPlaceholder:'For example, London — Tbilisi',optional:'Optional',currency:'Currency',bookingSaved:'Booking added',emptyBookings:'No bookings yet. Add a ticket or a stay.',delete:'Delete',confirmDelete:'Confirm deletion',deleteTripWarning:'This trip and its bookings will be deleted from this device.',deleted:'Deleted',route:'Plan',tripBookings:'Bookings',tripNotes:'Notes',day:'Day',arrival:'Arrive and get to know the place',exploration:'Time for your own discoveries',returnHome:'The journey home',planHint:'A draft plan. Save your own itinerary in Notes.',noNotes:'Add your ideas and plans.',saveNotes:'Save notes',noBookingTrip:'No bookings for this journey yet.',city:'City',cityEn:'City name in English',latitude:'Latitude',longitude:'Longitude',coordinatesHint:'Coordinates place your pin accurately. Latitude: −90 to 90; longitude: −180 to 180. You can copy them from a map.',quickCity:'Choose a city',customCity:'Another place',placeSaved:'A new place in your atlas',duplicate:'This city is already marked.',visitedCountry:'Visited country',unvisitedCountry:'Still to discover',profile:'Your profile',profileName:'What should we call you?',profileSaved:'Profile updated',deviceData:'Data is stored in this browser. Download a backup to move it to another device.',export:'Download data',import:'Restore from file',importSuccess:'Data restored',importError:'Could not read this travelsplit file.',storageError:'Your browser could not save the data. Download a backup from your profile.',chooseTrip:'Choose a trip',emptyTripBooking:'Create a trip first.',removePlace:'Remove pin',viewTrip:'Open trip',install:'Install app',installHint:'On iPhone: Share → Add to Home Screen. On Android and desktop: choose Install app in your browser menu.',backup:'Backup',close:'Close',appReady:'Your personal atlas, always with you.'}};
const countries={RUS:['Россия','Russia'],ITA:['Италия','Italy'],JPN:['Япония','Japan'],GEO:['Грузия','Georgia'],TUR:['Турция','Türkiye'],FRA:['Франция','France'],ESP:['Испания','Spain'],PRT:['Португалия','Portugal'],GBR:['Великобритания','United Kingdom'],DEU:['Германия','Germany'],CHE:['Швейцария','Switzerland'],AUT:['Австрия','Austria'],GRC:['Греция','Greece'],USA:['США','United States'],CAN:['Канада','Canada'],MEX:['Мексика','Mexico'],BRA:['Бразилия','Brazil'],ARG:['Аргентина','Argentina'],KAZ:['Казахстан','Kazakhstan'],ARM:['Армения','Armenia'],AZE:['Азербайджан','Azerbaijan'],UZB:['Узбекистан','Uzbekistan'],THA:['Таиланд','Thailand'],IDN:['Индонезия','Indonesia'],CHN:['Китай','China'],KOR:['Южная Корея','South Korea'],IND:['Индия','India'],VNM:['Вьетнам','Vietnam'],AUS:['Австралия','Australia'],NZL:['Новая Зеландия','New Zealand'],EGY:['Египет','Egypt'],MAR:['Марокко','Morocco'],ZAF:['ЮАР','South Africa'],ARE:['ОАЭ','United Arab Emirates'],NOR:['Норвегия','Norway'],SWE:['Швеция','Sweden'],FIN:['Финляндия','Finland'],ISL:['Исландия','Iceland'],CZE:['Чехия','Czechia'],POL:['Польша','Poland'],HRV:['Хорватия','Croatia'],MNE:['Черногория','Montenegro'],SRB:['Сербия','Serbia'],NLD:['Нидерланды','Netherlands'],BEL:['Бельгия','Belgium'],HUN:['Венгрия','Hungary'],BLR:['Беларусь','Belarus'],KGZ:['Кыргызстан','Kyrgyzstan']};
const cityPresets=[['Париж','Paris','FRA',48.86,2.35],['Лондон','London','GBR',51.51,-.12],['Барселона','Barcelona','ESP',41.39,2.17],['Санкт-Петербург','Saint Petersburg','RUS',59.93,30.32],['Алматы','Almaty','KAZ',43.24,76.95],['Бангкок','Bangkok','THA',13.76,100.5],['Нью-Йорк','New York','USA',40.71,-74],['Лиссабон','Lisbon','PRT',38.72,-9.14],['Токио','Tokyo','JPN',35.68,139.69],['Тбилиси','Tbilisi','GEO',41.72,44.79],['Рим','Rome','ITA',41.9,12.5],['Дубай','Dubai','ARE',25.2,55.27]];
let data=globalThis.TravelSplitMargo?.migrate(Store.load()) ?? Store.load(),lang=Store.pref('lang','ru'),theme=Store.pref('theme','dark'),view='home',filter='all',query='',slide=0,worldData=null,mapBox={x:0,y:0,w:1000,h:500},mapDrag=null,detailId=null,detailTab='route',deferredInstall=null;
if(!copy[lang])lang='ru';if(!['dark','light'].includes(theme))theme='dark';
const $=s=>document.querySelector(s),t=k=>copy[lang][k]||k,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),local=v=>typeof v==='object'&&v!==null?v[lang]||v.ru||v.en||'':v||'',cn=(id,fallback)=>countries[id]?.[lang==='ru'?0:1]||fallback||id,uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2),date=d=>new Date(d+'T12:00:00').toLocaleDateString(lang==='ru'?'ru-RU':'en-GB',{day:'numeric',month:'short',year:'numeric'}),range=tr=>`${date(tr.start)} — ${date(tr.end)}`,duration=tr=>Math.round((new Date(tr.end)-new Date(tr.start))/864e5)+1;
function persist(){if(!Store.save(data))toast(t('storageError'))}
let toastTimer;function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function setTheme(){document.documentElement.dataset.theme=theme;$('meta[name="theme-color"]').content=theme==='dark'?'#101e17':'#edf0e7';$('#theme').setAttribute('aria-label',lang==='ru'?'Сменить светлую / тёмную тему':'Switch light / dark theme');$('#theme').setAttribute('aria-pressed',String(theme==='light'))}
function nav(){const items=[['home','home'],['trips','trip'],['bookings','booking'],['atlas','map'],['photos','photo']];$('#desktop-nav').innerHTML=items.map(([v,i])=>`<button data-view="${v}" title="${esc(t(v))}" class="${view===v?'active':''}" ${view===v?'aria-current="page"':''}>${icon(i)}<span>${t(v)}</span></button>`).join('');$('#mobile-nav').innerHTML=items.map(([v,i])=>`<button data-view="${v}" title="${esc(t(v))}" class="${view===v?'active':''}" ${view===v?'aria-current="page"':''}>${icon(i)}${t(v)}</button>`).join('');$('#language').innerHTML=lang==='ru'?'RU <span>/ EN</span>':'EN <span>/ RU</span>';$('#profile').textContent=currentMember().displayName?.[0]?.toUpperCase()||'А';$('#profile').classList.toggle('has-invitations',data.invitations.some(i=>i.inviteeUserId===currentMember().id&&i.status==='PENDING'));$('#profile').setAttribute('aria-label',t('profile'));$('#close-modal').setAttribute('aria-label',t('close'));document.documentElement.lang=lang;document.title=lang==='ru'?'travelsplit — ваш личный атлас':'travelsplit — your personal atlas';document.querySelectorAll('nav').forEach(n=>n.setAttribute('aria-label',lang==='ru'?'Навигация':'Navigation'));setTheme()}
function navigate(destination){
  const sections=['home','trips','bookings','atlas','photos'];
  const target=sections.includes(destination)?destination:'home';
  const direction=Math.sign(sections.indexOf(target)-sections.indexOf(view));
  view=target;filter='all';query='';
  history.replaceState(null,'','#'+target);
  render();
  window.scrollTo({top:0,behavior:'instant'});
  globalThis.JourneyMotion?.enterPage(true,direction);
}
function tripCard(tr){return `<button class="trip-card" data-trip="${esc(tr.id)}"><div class="trip-photo"><img src="assets/${esc(tr.image||'mountains')}.jpg" alt="${esc(local(tr.name))}" loading="lazy"><span class="pill">${icon(tr.status==='completed'?'check':'calendar')}${t(tr.status)}</span></div><div class="trip-content"><span class="eyebrow">${esc(local(tr.country))}</span><h3>${esc(local(tr.name))}</h3><div class="trip-bottom"><span>${icon('calendar')}${range(tr)}</span>${icon('chevron')}</div></div></button>`}
function stats(){const count=new Set(data.places.map(p=>p.country)).size,days=visibleTrips().filter(tr=>tr.status==='completed').reduce((s,tr)=>s+duration(tr),0);return `<div class="stats-strip">${[[count,'countries'],[data.places.length,'cities'],[visibleTrips().length,'journeys'],[days,'days']].map(([n,k])=>`<div class="stat"><strong>${String(n).padStart(2,'0')}</strong><span>${t(k)}</span></div>`).join('')}</div>`}
function heroTrips(){return [...visibleTrips().filter(tr=>tr.status==='planned'),...visibleTrips().filter(tr=>tr.status!=='planned')]}
function heroTrip(){const options=heroTrips();return options[slide%Math.max(1,options.length)]}
function journeyDeck(options, selected){
  const cards=options.map((tr,index)=>`
    <button type="button" class="journey-card" data-journey-index="${index}" aria-label="${esc(local(tr.name))}">
      <img src="assets/${esc(tr.image||'mountains')}.jpg" alt="" draggable="false" ${index===selected?'fetchpriority="high"':'loading="lazy"'}>
      <span class="journey-preview-name" aria-hidden="true">${esc(local(tr.name))}</span>
      <span class="journey-card-caption" aria-hidden="true">
        <span class="journey-card-place">${esc([local(tr.country),t(tr.status)].filter(Boolean).join(' · '))}</span>
        <strong class="serif">${esc(local(tr.name))}</strong>
        <span class="journey-card-dates">${esc(range(tr))}</span>
        <span class="journey-card-link">${t('open')}${icon('chevron')}</span>
      </span>
    </button>`).join('');
  const dots=options.map((tr,index)=>`<button type="button" data-journey-index="${index}" aria-label="${esc(local(tr.name))}" aria-pressed="${index===selected}"></button>`).join('');
  return `
    <div class="journey-stage">
      <div class="journey-deck" role="group" aria-label="${lang==='ru'?'Карточки поездок':'Trip cards'}">${cards}</div>
    </div>
    <div class="journey-toolbar">
      <span class="carousel-count" aria-hidden="true">${journeyCount(selected,options.length)}</span>
      <div class="journey-dots" role="group" aria-label="${lang==='ru'?'Выбор поездки':'Choose a trip'}">${dots}</div>
      <div class="carousel-controls">
        <button type="button" class="icon-button" data-action="prev" aria-label="${lang==='ru'?'Предыдущая поездка':'Previous trip'}">${icon('left')}</button>
        <button type="button" class="icon-button" data-action="next" aria-label="${lang==='ru'?'Следующая поездка':'Next trip'}">${icon('chevron')}</button>
      </div>
    </div>`;
}
function journeyCount(index,total){return [total?index+1:0,total].map(n=>String(n).padStart(2,'0')).join(' / ')}
function journeyGallery(){
  const options=heroTrips(),selected=slide%Math.max(1,options.length);
  return `
    <section class="hero journey-gallery" aria-labelledby="journey-heading">
      <header class="journey-heading">
        <div><h1 id="journey-heading">${lang==='ru'?'Ваши поездки':'Your trips'}</h1>
        <p>${t('welcome')} ${esc(currentMember().displayName)}.</p></div>
        <button type="button" class="journey-all" data-view="trips">${t('allTrips')}${icon('chevron')}</button>
      </header>
      ${options.length?journeyDeck(options,selected):`
        <div class="journey-empty">
          <p>${t('newChapterSub')}</p>
          <button class="primary" type="button" data-action="create-trip">${t('create')}${icon('plus')}</button>
        </div>`}
    </section>`;
}

function home(){return `<div class="page">${journeyGallery()}${stats()}<section><div class="section-head"><div><span class="eyebrow">${t('yourSpace')}</span><h2>${t('everything')}</h2></div></div><div class="section-shortcuts">${[['trips','trip','tripSub'],['bookings','booking','bookingSub'],['atlas','map','atlasSub'],['photos','photo','photoSub']].map(([v,i,s])=>`<button class="shortcut" data-view="${v}"><span class="shortcut-icon">${icon(i)}</span><span><strong>${t(v)}</strong><small>${t(s)}</small></span></button>`).join('')}</div></section><section><div class="section-head"><div><span class="eyebrow">${t('upcoming')}</span><h2>${t('upcomingTitle')}</h2></div><button class="text-button" data-view="trips">${t('allTrips')}</button></div><div class="trip-grid">${visibleTrips().filter(tr=>tr.status==='planned').slice(0,2).map(tripCard).join('')}<button class="trip-card create-card" data-action="create-trip"><span class="icon-button">${icon('plus')}</span><h3 class="serif" style="font-size:31px">${t('newChapter')}</h3><p>${t('newChapterSub')}</p></button></div></section><section class="journal-banner"><div><h2>${t('banner')}</h2><p>${t('bannerSub')}</p></div><button class="primary" data-view="atlas">${t('explore')}${icon('map')}</button></section></div>`}
function trips(){return `<div class="page"><div class="section-head"><div><span class="eyebrow">${t('trips')}</span><h1 style="font-size:clamp(46px,5vw,74px);margin:20px 0">${t('tripsTitle')}</h1><p>${t('tripsIntro')}</p></div><button class="primary" data-action="create-trip">${icon('plus')}${t('create')}</button></div><div class="filters"><div class="segmented" role="group" aria-label="${t('status')}">${['all','planned','completed'].map(k=>`<button data-filter="${k}" class="${filter===k?'active':''}" aria-pressed="${filter===k}">${t(k)}</button>`).join('')}</div><div class="search">${icon('search')}<input id="trip-search" aria-label="${t('search')}" placeholder="${t('search')}" value="${esc(query)}" type="search"></div></div><div class="trip-grid" id="trip-results">${tripResults()}</div></div>`}
function tripResults(){const list=visibleTrips().filter(tr=>(filter==='all'||tr.status===filter)&&`${local(tr.name)} ${local(tr.country)}`.toLowerCase().includes(query.toLowerCase()));return list.length?list.map(tripCard).join(''):`<div class="empty">${t(query?'noResults':'noTrips')}${!query?`<br><button class="primary" data-action="create-trip">${icon('plus')}${t('create')}</button>`:''}</div>`}
function bookingName(b){return lang==='en'&&b.titleEn?b.titleEn:b.title}
function money(b){return b.amount?new Intl.NumberFormat(lang==='ru'?'ru-RU':'en-GB',{style:'currency',currency:b.currency||'RUB',maximumFractionDigits:0}).format(Number(b.amount)):'—'}
function bookingRow(b){const tr=data.trips.find(tr=>tr.id===b.tripId);return `<article class="booking"><div class="booking-icon">${bookingIcon(b.type)}</div><div><span class="eyebrow">${esc(tr?local(tr.name):t('trip'))} · ${bookingLabel(b.type)}</span><h3>${esc(bookingName(b))}</h3><small>${esc(b.code||'—')}</small></div><div class="booking-date"><small>${t('date')}</small><p style="margin-top:7px">${date(b.date)}</p></div><div class="booking-price"><small>${t('cost')}</small><p style="margin-top:7px">${money(b)}</p></div><div class="booking-actions"><span class="pill">${t('saved')}</span><button class="ghost" data-booking="${esc(b.id)}">${t('details')}</button></div></article>`}
function bookings(){return `<div class="page"><div class="section-head"><div><h1 style="font-size:clamp(45px,5vw,74px);margin:20px 0">${t('bookingTitle')}</h1></div><button class="primary" data-action="create-booking">${icon('plus')}${t('addBooking')}</button></div><div class="filters"><div class="segmented" role="group" aria-label="${t('type')}">${['all',...bookingTypes].map(k=>`<button data-booking-filter="${k}" class="${filter===k?'active':''}" aria-pressed="${filter===k}">${bookingLabel(k)}</button>`).join('')}</div></div><div class="booking-list">${visibleBookings().filter(b=>filter==='all'||b.type===filter).map(bookingRow).join('')||`<div class="empty">${t('emptyBookings')}</div>`}</div></div>`}
function atlasWorld(){const grouped={};for(const p of data.places)(grouped[p.country]??=[]).push(p);return `<div class="page"><div class="section-head"><div><span class="eyebrow">${t('atlasEyebrow')}</span><h1 style="font-size:clamp(48px,5vw,74px);margin:20px 0">${t('atlasTitle')}</h1><p>${t('atlasIntro')}</p></div><button class="primary" data-action="create-place">${icon('plus')}${t('addPlace')}</button></div>${stats()}<div class="atlas-layout"><div class="map-panel"><div class="map-top"><span class="eyebrow">${t('atlas')}</span></div><div class="map-tip" id="map-tip" role="status"></div><div id="world-map"><div class="map-loading">${lang==='ru'?'Разворачиваем карту…':'Unfolding the map…'}</div></div><div class="map-legend"><i></i>${t('visited')}</div><div class="map-controls"><button data-zoom="in" aria-label="${lang==='ru'?'Приблизить':'Zoom in'}">+</button><button data-zoom="out" aria-label="${lang==='ru'?'Отдалить':'Zoom out'}">−</button><button data-zoom="reset">${t('reset')}</button></div></div><aside class="atlas-sidebar"><span class="eyebrow">${t('myPlaces')}</span><h3 class="serif">${data.places.length} ${lang==='ru'?'точек на карте':'places on the map'}</h3>${Object.entries(grouped).map(([id,places])=>`<div class="country-row"><div class="country-title"><span>${esc(cn(id))}</span><span style="color:var(--muted)">${places.length}</span></div><div class="city-chips">${places.map(p=>`<button class="city-chip" data-place="${esc(p.id)}">${esc(lang==='en'?p.cityEn||p.city:p.city)}</button>`).join('')}</div></div>`).join('')||`<p class="description">${t('atlasIntro')}</p>`}<button class="primary" data-action="create-place">${icon('plus')}${t('addPlace')}</button><p class="atlas-note">${t('mapHint')}</p></aside></div></div>`}
function render(){ensureCollaboration();disposeAtlasMap();nav();$('#main').innerHTML=({home,trips,bookings,atlas,photos:photoAlbums}[view])();if(view==='atlas')mountAtlas();hydratePhotos();globalThis.JourneyMotion?.mount();globalThis.TravelSplitMargo?.updateUI()}
function openModal(label,html){$('#modal').classList.remove('photo-lightbox');$('#modal-label').textContent=label;$('#modal-body').innerHTML=html;if(!$('#modal').open)$('#modal').showModal();globalThis.TravelSplitMargo?.updateUI()}
function closeModal(){$('#modal').classList.remove('photo-lightbox');$('#modal').close();detailId=null}
function field(label,name,opts={}){return `<label class="field ${opts.full?'full':''}">${label}<input name="${name}" ${opts.type?`type="${opts.type}"`:'type="text"'} ${opts.required?'required':''} ${opts.min!==undefined?`min="${opts.min}"`:''} ${opts.max!==undefined?`max="${opts.max}"`:''} ${opts.step?`step="${opts.step}"`:''} maxlength="${opts.maxlength||200}" placeholder="${esc(opts.placeholder||'')}" value="${esc(opts.value||'')}"></label>`}
function selectField(label,name,options,value,full=false){return `<label class="field ${full?'full':''}">${label}<select name="${name}">${options.map(([v,l])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`}
function formActions(text=t('save')){return `<p class="error" id="form-error" role="alert"></p><div class="form-actions"><button type="button" class="ghost" data-action="cancel">${t('cancel')}</button><button class="primary" type="submit">${text}</button></div>`}
function createTrip(){openModal(t('newChapter'),`<h2>${t('create')}</h2><form id="trip-form"><div class="form-grid">${field(t('title'),'name',{required:true,full:true,placeholder:t('tripName')})}${field(t('country'),'country',{required:true,full:true,placeholder:t('countryPlaceholder')})}${field(t('start'),'start',{type:'date',required:true})}${field(t('end'),'end',{type:'date',required:true})}${selectField(t('status'),'status',[['planned',t('planned')],['completed',t('completed')]],'planned')}${selectField(t('cover'),'image',['mountains','forest','italy','japan'].map(k=>[k,t(k)]),'mountains')}<label class="field full">${t('notes')}<textarea name="notes" maxlength="10000" placeholder="${t('notesPlaceholder')}"></textarea></label></div>${formActions(t('create'))}</form>`)}
const bookingTypes = ['flight', 'stay', 'train', 'car', 'bus', 'other'];
const bookingFields = {
  fromCity: ['Город отправления', 'Departure city'],
  toCity: ['Город прибытия', 'Arrival city'],
  city: ['Город', 'City'],
  originAirport: ['Аэропорт отправления', 'Departure airport'],
  destinationAirport: ['Аэропорт прибытия', 'Arrival airport'],
  departure: ['Отправление', 'Departure', 'datetime-local'],
  arrival: ['Прибытие', 'Arrival', 'datetime-local'],
  stopArrival: ['Прибытие на пересадку', 'Arrival for connection', 'datetime-local'],
  stopDeparture: ['Отправление с пересадки', 'Departure after connection', 'datetime-local'],
  stop: ['Город или аэропорт', 'City or airport'],
  room: ['Номер комнаты', 'Room number'],
  checkIn: ['Заселение', 'Check-in', 'datetime-local'],
  checkOut: ['Выселение', 'Check-out', 'datetime-local'],
  website: ['Ссылка на отель', 'Hotel link', 'url'],
  coach: ['Номер вагона', 'Coach number'],
  seat: ['Место', 'Seat'],
  pickup: ['Место сбора', 'Meeting point'],
  boarding: ['Время посадки', 'Boarding time', 'datetime-local'],
  rideStart: ['Начало поездки', 'Trip start', 'datetime-local'],
  rideMinutes: ['Время в пути, мин', 'Travel time in minutes', 'number'],
  departureStation: ['Вокзал отправления', 'Departure station'],
  stationAddress: ['Адрес вокзала', 'Station address'],
  arrivalStation: ['Место прибытия', 'Arrival location'],
};
const bookingSchemas = {
  flight: ['originAirport', 'destinationAirport', 'departure', 'arrival'],
  stay: ['city', 'room', 'checkIn', 'checkOut', 'website'],
  train: ['fromCity', 'toCity', 'departure', 'arrival', 'coach', 'seat'],
  car: ['pickup', 'boarding', 'rideStart', 'rideMinutes'],
  bus: ['departureStation', 'stationAddress', 'departure', 'arrival', 'arrivalStation'],
  other: [],
};
const bookingRequired = new Set([
  'departure', 'arrival', 'city', 'checkIn', 'checkOut', 'fromCity', 'toCity', 'pickup',
  'boarding', 'rideMinutes', 'departureStation', 'stationAddress', 'arrivalStation',
]);
const transferFields = ['stop', 'stopArrival', 'stopDeparture'];
const bookingLocale = (ru, en) => lang === 'ru' ? ru : en;
const bookingLabel = type => type === 'bus' ? bookingLocale('Автобус', 'Bus') : t(type);
const bookingTitle = type => type === 'stay' ? bookingLocale('Название отеля', 'Hotel name') : t('bookingName');
const bookingIcon = type => type === 'bus'
  ? '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 12h16M7 19v2m10-2v2M8 16h.01M16 16h.01"/></svg>'
  : icon(type);

function bookingField(key, name = key, required = bookingRequired.has(key)) {
  const [ru, en, type] = bookingFields[key];
  return field(bookingLocale(ru, en), name, {
    type, required, full: ['pickup', 'website', 'stationAddress', 'stop'].includes(key),
    min: type === 'number' ? 1 : undefined, step: type === 'number' ? 1 : undefined,
    maxlength: type === 'url' ? 1000 : 200,
  });
}

function transferForm() {
  return `<fieldset class="booking-transfer">
    <legend>${bookingLocale('Пересадка', 'Connection')}</legend>
    <div class="form-grid">${transferFields.map(key => bookingField(key, 'transfer-' + key, true)).join('')}</div>
    <button class="text-button" type="button" data-remove-transfer>${bookingLocale('Удалить пересадку', 'Remove connection')}</button>
  </fieldset>`;
}

function bookingTypeFields(type, active) {
  return `<fieldset class="booking-options" data-booking-type="${type}" ${active ? '' : 'hidden disabled'}>
    <legend>${bookingLabel(type)}</legend>
    <div class="form-grid">
      ${bookingSchemas[type].map(key => bookingField(key)).join('')}
      ${type === 'other' ? field(t('date'), 'date', { type: 'date', required: true }) : ''}
    </div>
    ${type === 'flight' ? `<div class="booking-transfers"></div><button type="button" class="ghost" data-add-transfer>${icon('plus')}${bookingLocale('Добавить пересадку', 'Add connection')}</button>` : ''}
  </fieldset>`;
}

function createBooking(tripId) {
  const trips = visibleTrips();
  if (!trips.length) {
    toast(t('emptyTripBooking'));
    createTrip();
    return;
  }
  openModal(t('bookings'), `<h2>${t('addBooking')}</h2><form id="booking-form">
    <div class="form-grid">
      ${selectField(t('trip'), 'tripId', trips.map(tr => [tr.id, local(tr.name)]), tripId || trips[0].id)}
      ${selectField(t('type'), 'type', bookingTypes.map(type => [type, bookingLabel(type)]), 'flight')}
      ${field(`<span data-booking-title>${bookingTitle('flight')}</span>`, 'title', { required: true, full: true })}
    </div>
    ${bookingTypes.map(type => bookingTypeFields(type, type === 'flight')).join('')}
    <div class="form-grid">
      ${field(t('bookingCode'), 'code', { placeholder: t('optional'), full: true })}
      ${field(t('cost'), 'amount', { type: 'number', min: 0, step: '.01', placeholder: t('optional') })}
      ${selectField(t('currency'), 'currency', [['RUB', '₽ · RUB'], ['EUR', '€ · EUR'], ['USD', '$ · USD'], ['KZT', '₸ · KZT'], ['GBP', '£ · GBP']], 'RUB')}
    </div>${formActions()}
  </form>`);
}

function safeHotelLink(value) {
  try {
    const link = new URL(value);
    return ['http:', 'https:'].includes(link.protocol) ? link.href : '';
  } catch {
    return '';
  }
}

function collectBooking(form, values, id) {
  const text = value => String(value ?? '').trim();
  const { type, tripId, amount, currency } = values;
  const title = text(values.title);
  if (!bookingTypes.includes(type) || !canViewTrip(tripId) || !title) return null;
  const details = Object.fromEntries(bookingSchemas[type].map(key => [key, text(values[key])]).filter(([, value]) => value));
  const day = values.date || (details.departure || details.checkIn || details.boarding || '').slice(0, 10);
  if (!day || bookingSchemas[type].some(key => bookingRequired.has(key) && !details[key])) return null;
  if (details.website && !safeHotelLink(details.website)) {
    const url = form.elements.namedItem('website');
    url.setCustomValidity(bookingLocale('Укажите ссылку с http:// или https://.', 'Enter a link that starts with http:// or https://.'));
    url.reportValidity();
    return null;
  }
  if (type === 'stay' && details.checkOut <= details.checkIn) {
    form.querySelector('#form-error').textContent = bookingLocale('Выселение должно быть позже заселения.', 'Check-out must be after check-in.');
    return null;
  }
  if (type === 'flight') {
    details.transfers = [...form.querySelectorAll('.booking-transfer')].map(stop =>
      Object.fromEntries(transferFields.map(key => [key, text(stop.querySelector('[name="transfer-' + key + '"]').value)])));
  }
  return { id, tripId, type, title, date: day, code: text(values.code), amount, currency, details };
}

function bookingDetailValue(key, value) {
  const type = bookingFields[key][2];
  if (type === 'url') {
    const link = safeHotelLink(value);
    return link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${bookingLocale('Открыть сайт отеля', 'Open hotel site')} ↗</a>` : '';
  }
  if (type === 'datetime-local' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) {
    return esc(date(value.slice(0, 10)) + ' · ' + value.slice(11));
  }
  return esc(value);
}

function bookingDetailRows(fields, data) {
  return fields.filter(key => typeof data?.[key] === 'string' && data[key]).map(key => {
    const value = bookingDetailValue(key, data[key]);
    return value ? `<div class="itinerary-item"><span>${bookingLocale(...bookingFields[key])}</span><strong>${value}</strong></div>` : '';
  }).join('');
}

function bookingDetail(id) {
  const b = visibleBookings().find(booking => booking.id === id);
  if (!b) return;
  const tr = data.trips.find(tr => tr.id === b.tripId);
  const transfers = Array.isArray(b.details?.transfers) ? b.details.transfers : [];
  openModal(bookingLabel(b.type), `<h2>${esc(bookingName(b))}</h2>
    <div class="detail-meta"><span class="pill">${icon('calendar')}${date(b.date)}</span><span class="pill">${money(b)}</span></div>
    <div class="itinerary-item"><span>${t('trip')}</span><strong>${esc(local(tr?.name) || '—')}</strong></div>
    ${b.code ? `<div class="itinerary-item"><span>${t('bookingCode')}</span><strong>${esc(b.code)}</strong></div>` : ''}
    ${bookingDetailRows(bookingSchemas[b.type] || [], b.details)}
    ${transfers.map((stop, i) => `<section class="booking-detail-connection"><h3>${bookingLocale('Пересадка', 'Connection')} ${i + 1}</h3>${bookingDetailRows(transferFields, stop)}</section>`).join('')}
    <div class="form-actions"><button class="ghost danger" data-delete-booking="${esc(id)}">${t('delete')}</button>
      ${tr ? `<button class="primary" data-trip="${esc(tr.id)}">${t('viewTrip')}</button>` : ''}
    </div>`);
}

document.addEventListener('change', event => {
  const select = event.target;
  const form = select.form;
  if (form?.id !== 'booking-form' || select.name !== 'type') return;
  form.querySelectorAll('[data-booking-type]').forEach(section => {
    section.hidden = section.disabled = section.dataset.bookingType !== select.value;
  });
  form.querySelector('[data-booking-title]').textContent = bookingTitle(select.value);
  form.querySelector('#form-error').textContent = '';
});

document.addEventListener('input', event => {
  const input = event.target;
  if (input.form?.id !== 'booking-form') return;
  input.setCustomValidity('');
  input.form.querySelector('#form-error').textContent = '';
});

document.addEventListener('click', event => {
  const button = event.target.closest('[data-add-transfer], [data-remove-transfer]');
  if (!button?.form || button.form.id !== 'booking-form') return;
  const list = button.form.querySelector('.booking-transfers');
  const add = button.form.querySelector('[data-add-transfer]');
  if (button === add) {
    list.insertAdjacentHTML('beforeend', transferForm());
    list.lastElementChild.querySelector('input').focus();
  } else {
    button.closest('.booking-transfer').remove();
    add.focus();
  }
});
function tripDetail(id,tab='route'){if(!canViewTrip(id)){toast(ct('noAccess'));return}const tr=data.trips.find(tr=>tr.id===id);if(!tr)return;detailId=id;detailTab=tab;const days=duration(tr);let content='';if(tab==='route')content=`<div class="itinerary-item"><span class="day">01</span><span>${t('arrival')}</span></div>${days>2?`<div class="itinerary-item"><span class="day">02${days>3?'–'+String(days-1).padStart(2,'0'):''}</span><span>${t('exploration')}</span></div>`:''}${days>1?`<div class="itinerary-item"><span class="day">${String(days).padStart(2,'0')}</span><span>${t('returnHome')}</span></div>`:''}<p class="form-note">${t('planHint')}</p>`;if(tab==='bookings'){const list=visibleBookings().filter(b=>b.tripId===id);content=list.map(b=>`<div class="itinerary-item">${bookingIcon(b.type)}<div style="flex:1"><strong style="font-size:13px">${esc(bookingName(b))}</strong><p style="font-size:12px;color:var(--muted);margin-top:6px">${date(b.date)}</p></div><button class="ghost" data-booking="${esc(b.id)}">${t('details')}</button></div>`).join('')||`<p class="detail-text">${t('noBookingTrip')}</p>`;content+=`<div class="form-actions"><button class="primary" data-add-trip-booking="${esc(id)}">${icon('plus')}${t('addBooking')}</button></div>`}if(tab==='notes')content=`<form id="notes-form" data-id="${esc(id)}"><label class="field">${t('notes')}<textarea name="notes" style="min-height:150px" maxlength="10000" placeholder="${t('notesPlaceholder')}">${esc(local(tr.notes))}</textarea></label><div class="form-actions"><button type="submit" class="primary">${t('saveNotes')}</button></div></form>`;if(tab==='members')content=membersPanel(id);if(tab==='photos')content=tripAlbums(id);if(tab==='expenses')content=globalThis.TravelSplitMargo?.expenses(tr)||'';if(tab==='reminders')content=`<div data-margo-reminders data-trip-id="${esc(id)}"></div>`;openModal(local(tr.country),`<img class="detail-cover" src="assets/${esc(tr.image||'mountains')}.jpg" alt="${esc(local(tr.name))}"><h2 style="margin-bottom:15px">${esc(local(tr.name))}</h2><div class="detail-meta"><span class="pill">${icon('calendar')}${range(tr)}</span><button class="pill" data-toggle-status="${esc(id)}">${icon(tr.status==='completed'?'check':'calendar')}${t(tr.status)}</button></div><p class="detail-text">${esc(local(tr.notes))}</p>${memberSummary(id)}<div class="segmented detail-tabs">${[['route','route'],['members','members'],['photos','photos'],['bookings','tripBookings'],['notes','tripNotes'],...(globalThis.TravelSplitMargo?[['expenses',lang==='ru'?'Расходы':'Expenses']]:[]),...(globalThis.TravelSplitMargo?.canUseNotifications()?[['reminders',lang==='ru'?'Напоминания':'Reminders']]:[])].map(([v,k])=>`<button data-detail-tab="${v}" class="${tab===v?'active':''}" aria-pressed="${tab===v}">${t(k)}</button>`).join('')}</div>${content}${canManageTrip(id)?`<div class="form-actions" style="justify-content:flex-start"><button class="text-button danger" data-delete-trip="${esc(id)}">${icon('trash')}${t('delete')}</button></div>`:''}`)}
function createPlace(){openModal(t('atlas'),`<h2>${t('addPlace')}</h2><form id="place-form"><div class="form-grid">${selectField(t('quickCity'),'preset',[['',t('customCity')],...cityPresets.map((c,i)=>[String(i),c[lang==='ru'?0:1]])],'',true)}${field(t('city'),'city',{required:true})}${field(t('cityEn'),'cityEn',{placeholder:t('optional')})}${selectField(t('country'),'country',Object.entries(countries).sort((a,b)=>cn(a[0]).localeCompare(cn(b[0]),lang)).map(([id])=>[id,cn(id)]),'RUS',true)}${field(t('latitude'),'lat',{type:'number',required:true,min:-90,max:90,step:'any'})}${field(t('longitude'),'lon',{type:'number',required:true,min:-180,max:180,step:'any'})}</div><p class="form-note">${t('coordinatesHint')}</p>${formActions()}</form>`)}
function placeDetail(id){const p=data.places.find(p=>p.id===id);if(!p)return;openModal(cn(p.country),`<h2>${esc(lang==='en'?p.cityEn||p.city:p.city)}</h2><p class="detail-text">${icon('pin')} ${Number(p.lat).toFixed(3)}, ${Number(p.lon).toFixed(3)}</p><div class="form-actions"><button class="ghost danger" data-delete-place="${esc(id)}">${t('removePlace')}</button><button class="primary" data-focus-place="${esc(id)}">${t('atlas')}</button></div>`)}
function profileLegacy(){openModal('travelsplit ✳',`<h2>${t('profile')}</h2><div class="profile-info"><span class="avatar">${esc(data.profile?.[0]||'А')}</span><div><strong>${esc(data.profile)}</strong><p>${t('appReady')}</p></div></div><form id="profile-form">${field(t('profileName'),'profile',{required:true,value:data.profile,maxlength:40})}<div class="form-actions"><button class="primary" type="submit">${t('save')}</button></div></form><p class="form-note">${t('deviceData')}</p><div class="form-actions" style="justify-content:flex-start;flex-wrap:wrap"><button class="ghost" data-action="export">${t('export')}</button><label class="ghost" style="cursor:pointer">${t('import')}<input type="file" id="import-data" accept="application/json,.json" hidden></label></div><div class="itinerary-item"><button class="text-button" data-action="install">${t('install')}</button></div>`)}
function geoPath(geometry){const poly=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;return poly.map(p=>p.map(r=>r.map(([lon,lat],i)=>`${i?'L':'M'}${((lon+180)/360*1000).toFixed(2)},${((90-lat)/180*500).toFixed(2)}`).join('')+'Z').join('')).join('')}
async function drawMap(){if(!worldData){try{const res=await fetch('world.geojson');if(!res.ok)throw Error();worldData=await res.json()}catch(e){if($('#world-map'))$('#world-map').innerHTML=`<div class="map-loading">${t('mapError')}</div>`;return}}if(view!=='atlas'||!$('#world-map'))return;const visited=new Set(data.places.map(p=>p.country));$('#world-map').innerHTML=`<svg class="world" viewBox="${mapBox.x} ${mapBox.y} ${mapBox.w} ${mapBox.h}" role="group" aria-label="${t('mapLabel')}"><g>${worldData.features.filter(f=>f.id!=='ATA').map(f=>`<path class="map-country ${visited.has(f.id)?'visited':''}" d="${geoPath(f.geometry)}" data-country="${esc(f.id)}" data-country-name="${esc(f.properties.name)}" fill-rule="evenodd" tabindex="0" role="button" aria-label="${esc(cn(f.id,f.properties.name))}"><title>${esc(cn(f.id,f.properties.name))}</title></path>`).join('')}</g><g id="map-pins">${data.places.map(p=>{const x=(p.lon+180)/360*1000,y=(90-p.lat)/180*500;return `<g class="map-marker" data-place="${esc(p.id)}" role="button" tabindex="0" aria-label="${esc(lang==='en'?p.cityEn||p.city:p.city)}" transform="translate(${x} ${y})"><circle r="4.5"/><text x="8" y="-7">${esc(lang==='en'?p.cityEn||p.city:p.city)}</text></g>`}).join('')}</g></svg>`;applyMapBox()}
function applyMapBox(){const svg=$('svg.world');if(!svg)return;svg.setAttribute('viewBox',`${mapBox.x} ${mapBox.y} ${mapBox.w} ${mapBox.h}`);const scale=mapBox.w/Math.max(280,svg.clientWidth||1000);document.querySelectorAll('.map-marker').forEach(el=>{const p=data.places.find(p=>p.id===el.dataset.place);if(p)el.setAttribute('transform',`translate(${(p.lon+180)/360*1000} ${(90-p.lat)/180*500}) scale(${scale})`)})}
function zoomMap(direction){if(direction==='reset'){mapBox={x:0,y:0,w:1000,h:500}}else{const ratio=direction==='in'?.7:1/.7;const w=Math.max(100,Math.min(1200,mapBox.w*ratio)),h=w/2;mapBox={x:mapBox.x+(mapBox.w-w)/2,y:mapBox.y+(mapBox.h-h)/2,w,h}}applyMapBox()}
function countryTip(id,name){const el=$('#map-tip');if(!el)return;el.textContent=`${cn(id,name)} · ${t(data.places.some(p=>p.country===id)?'visitedCountry':'unvisitedCountry')}`;el.classList.add('visible')}
function exportData(){const blob=new Blob([JSON.stringify({app:'travelsplit',version:1,data},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='travelsplit-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function validateBackupBase(d){return d&&typeof d.profile==='string'&&d.profile.length<=40&&Array.isArray(d.trips)&&Array.isArray(d.bookings)&&Array.isArray(d.places)&&d.trips.every(tr=>typeof tr.id==='string'&&typeof local(tr.name)==='string'&&typeof local(tr.country)==='string'&&['planned','completed'].includes(tr.status)&&['mountains','forest','italy','japan'].includes(tr.image)&&/^\d{4}-\d\d-\d\d$/.test(tr.start)&&/^\d{4}-\d\d-\d\d$/.test(tr.end)&&Number.isFinite(duration(tr))&&duration(tr)>0)&&d.bookings.every(b=>typeof b.id==='string'&&typeof b.title==='string'&&d.trips.some(tr=>tr.id===b.tripId)&&bookingTypes.includes(b.type)&&/^\d{4}-\d\d-\d\d$/.test(b.date)&&['RUB','EUR','USD','KZT','GBP'].includes(b.currency)&&(!b.amount||Number.isFinite(+b.amount)))&&d.places.every(p=>typeof p.id==='string'&&typeof p.city==='string'&&countries[p.country]&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180)}
async function deleteTripFromDialog(button) {
  const id = button.dataset.confirmDeleteTrip;
  if (button.disabled) return;
  const trip = data.trips.find(item => item.id === id);
  if (!trip || !canManageTrip(id)) { toast(ct("noManage")); return; }
  button.disabled = true;
  try {
    if (trip.serverSynced) await globalThis.TravelSplitMargo.deleteTrip(id);
    cleanupTripCollaboration(id);
    data.trips = data.trips.filter(item => item.id !== id);
    data.bookings = data.bookings.filter(item => item.tripId !== id);
    persist();
    if (button.isConnected) closeModal();
    render();
    toast(t("deleted"));
  } catch (error) {
    button.disabled = false;
    toast(error.message || t("storageError"));
  }
}

async function saveTripNotesFromForm(form, notes) {
  const id = form.dataset.id;
  const trip = data.trips.find(item => item.id === id);
  if (!trip || !canViewTrip(id)) return;
  const button = form.querySelector('[type=submit]');
  if (button.disabled) return;
  button.disabled = true;
  try {
    const saved = trip.serverSynced ? await globalThis.TravelSplitMargo.saveTripNotes(id, notes) : notes;
    const current = data.trips.find(item => item.id === id);
    if (!current) return;
    current.notes = saved;
    persist();
    if (form.isConnected) tripDetail(id, "notes");
    toast(t("saved"));
  } catch (error) {
    toast(error.message || t("storageError"));
  } finally {
    button.disabled = false;
  }
}

document.addEventListener('click',e=>{const b=e.target.closest('button,[data-country],[data-place]');if(!b)return;if(b.dataset.view){closeModal();navigate(b.dataset.view);return}if(b.dataset.trip){tripDetail(b.dataset.trip);return}if(b.dataset.booking){bookingDetail(b.dataset.booking);return}if(b.dataset.place){if(mapDrag?.moved)return;placeDetail(b.dataset.place);return}if(b.dataset.country){if(!mapDrag?.moved)countryTip(b.dataset.country,b.dataset.countryName);return}if(b.dataset.zoom){zoomMap(b.dataset.zoom);return}if(b.dataset.filter){filter=b.dataset.filter;render();return}if(b.dataset.bookingFilter){filter=b.dataset.bookingFilter;render();return}if(b.dataset.detailTab){tripDetail(detailId,b.dataset.detailTab);return}if(b.dataset.addTripBooking){createBooking(b.dataset.addTripBooking);return}if(b.dataset.toggleStatus){const tr=data.trips.find(tr=>tr.id===b.dataset.toggleStatus);tr.status=tr.status==='planned'?'completed':'planned';persist();render();tripDetail(tr.id,detailTab);return}if(b.dataset.deleteTrip){const id=b.dataset.deleteTrip;openModal(t('delete'),`<h2>${t('confirmDelete')}</h2><p class="description">${data.trips.find(trip=>trip.id===id)?.serverSynced ? bookingLocale('Поездка и её брони будут удалены.', 'The trip and its bookings will be deleted.') : t('deleteTripWarning')}</p><div class="form-actions"><button class="ghost" data-trip="${esc(id)}">${t('cancel')}</button><button class="primary" data-confirm-delete-trip="${esc(id)}">${t('delete')}</button></div>`);return}if(b.dataset.confirmDeleteTrip){void deleteTripFromDialog(b);return}if(b.dataset.deleteBooking){if(!visibleBookings().some(item=>item.id===b.dataset.deleteBooking))return;data.bookings=data.bookings.filter(br=>br.id!==b.dataset.deleteBooking);persist();closeModal();render();toast(t('deleted'));return}if(b.dataset.deletePlace){data.places=data.places.filter(p=>p.id!==b.dataset.deletePlace);persist();closeModal();render();toast(t('deleted'));return}if(b.dataset.focusPlace){atlasMode='world';const p=data.places.find(p=>p.id===b.dataset.focusPlace);closeModal();mapBox={x:(p.lon+180)/360*1000-120,y:(90-p.lat)/180*500-60,w:240,h:120};navigate('atlas');return}const action=b.dataset.action;if(action==='create-trip')createTrip();if(action==='create-booking')createBooking();if(action==='create-place')createPlace();if(action==='cancel')closeModal();if(action==='next'||action==='prev'){const count=heroTrips().length;if(globalThis.JourneyMotion){JourneyMotion.shift(action==='next'?1:-1)}else{slide=(slide+(action==='next'?1:-1)+Math.max(count,1))%Math.max(count,1);render()}}if(action==='export')exportData();if(action==='install'){if(deferredInstall){deferredInstall.prompt();deferredInstall=null}else toast(t('installHint'))}});
$('#theme').addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';Store.setPref('theme',theme);setTheme();globalThis.TravelSplitMargo?.updateUI()});$('#language').addEventListener('click',()=>{lang=lang==='ru'?'en':'ru';Store.setPref('lang',lang);closeModal();render()});$('#profile').addEventListener('click',profile);$('#close-modal').addEventListener('click',closeModal);$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}});
document.addEventListener('input',e=>{if(e.target.id==='trip-search'){query=e.target.value;$('#trip-results').innerHTML=tripResults()}if(e.target.name==='start'){const end=$('#trip-form [name=end]');if(end)end.min=e.target.value}});
document.addEventListener('change',async e=>{if(e.target.name==='preset'&&e.target.value!==''){const c=cityPresets[+e.target.value],f=$('#place-form');f.elements.city.value=c[0];f.elements.cityEn.value=c[1];f.elements.country.value=c[2];f.elements.lat.value=c[3];f.elements.lon.value=c[4]}if(e.target.id==='import-data'&&e.target.files[0]){try{const file=e.target.files[0];if(file.size>5e6)throw Error();const parsed=JSON.parse(await file.text());if(parsed.app!=='travelsplit'||!validateBackup(parsed.data))throw Error();data=parsed.data;persist();closeModal();render();toast(t('importSuccess'))}catch(err){toast(t('importError'))}}});
document.addEventListener('submit',e=>{const f=e.target;if(!['trip-form','booking-form','place-form','notes-form','profile-form'].includes(f.id))return;e.preventDefault();const v=Object.fromEntries(new FormData(f)),id=uid();if(f.id==='trip-form'){if(v.end<v.start){$('#form-error').textContent=t('invalidDates');return}if(!v.name.trim()||!v.country.trim())return;if(globalThis.TravelSplitMargo?.accountId&&typeof globalThis.TravelSplitMargo.createTrip==='function'){const submitBtn=f.querySelector('[type=submit]');if(submitBtn)submitBtn.disabled=true;globalThis.TravelSplitMargo.createTrip({title:v.name.trim(),destination:v.country.trim(),startsOn:v.start,endsOn:v.end,currency:'RUB',budgetMinor:0,description:v.notes.trim(),coverImageUrl:v.image},v.status).then(()=>{closeModal();navigate('trips');toast(t('tripCreated'))}).catch(err=>{if(submitBtn)submitBtn.disabled=false;const errEl=$('#form-error');if(errEl)errEl.textContent=err?.message||t('storageError')});return}data.trips.push({id,name:v.name.trim(),country:v.country.trim(),start:v.start,end:v.end,status:v.status,image:v.image,notes:v.notes.trim()});persist();closeModal();navigate('trips');toast(t('tripCreated'))}if(f.id==='booking-form'){const booking=collectBooking(f,v,id);if(!booking)return;data.bookings.push(booking);if(!Store.save(data)){data.bookings.pop();$('#form-error').textContent=t('storageError');return}closeModal();navigate('bookings');toast(t('bookingSaved'))}if(f.id==='place-form'){if(!v.city.trim())return;if(data.places.some(p=>p.country===v.country&&p.city.toLowerCase()===v.city.trim().toLowerCase())){$('#form-error').textContent=t('duplicate');return}data.places.push({id,city:v.city.trim(),cityEn:v.cityEn.trim()||v.city.trim(),country:v.country,lat:+v.lat,lon:+v.lon});persist();closeModal();navigate('atlas');toast(t('placeSaved'))}if(f.id==='notes-form'){void saveTripNotesFromForm(f,v.notes.trim())}if(f.id==='profile-form'){if(!v.profile.trim())return;data.profile=v.profile.trim();currentMember().displayName=data.profile;persist();closeModal();render();toast(t('profileSaved'))}});
document.addEventListener('keydown',e=>{const c=e.target.closest('[data-country],.map-marker');if(c&&['Enter',' '].includes(e.key)){e.preventDefault();c.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
document.addEventListener('pointerdown',e=>{const svg=e.target.closest('svg.world');if(!svg)return;mapDrag={x:e.clientX,y:e.clientY,box:{...mapBox},moved:false,pointer:e.pointerId}});
document.addEventListener('pointermove',e=>{if(!mapDrag||e.pointerId!==mapDrag.pointer)return;const svg=$('svg.world');if(!svg)return;const dx=e.clientX-mapDrag.x,dy=e.clientY-mapDrag.y;if(Math.abs(dx)+Math.abs(dy)>5)mapDrag.moved=true;if(mapDrag.moved){const rect=svg.getBoundingClientRect(),ratio=Math.min(rect.width/mapBox.w,rect.height/mapBox.h);mapBox.x=Math.max(-250,Math.min(1100-mapBox.w,mapDrag.box.x-dx/ratio));mapBox.y=Math.max(-200,Math.min(650-mapBox.h,mapDrag.box.y-dy/ratio));applyMapBox()}});
document.addEventListener('pointerup',()=>{setTimeout(()=>{mapDrag=null},80)});document.addEventListener('pointercancel',()=>{mapDrag=null});window.addEventListener('resize',()=>{if(view==='atlas')applyMapBox()});window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(['home','trips','bookings','atlas','photos'].includes(v)){view=v;filter='all';query='';render()}});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e});
view=['home','trips','bookings','atlas','photos'].includes(location.hash.slice(1))?location.hash.slice(1):'home';render();if(!globalThis.travelSplitSkipServiceWorker&&'serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
