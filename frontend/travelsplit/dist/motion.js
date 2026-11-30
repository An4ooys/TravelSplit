/* Living Forest: presentation-only motion. Trip access and records stay in the app. */
'use strict';
const JourneyMotion=(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  let allowed=Store.pref('motion','on')!=='off', lastSource='', backgroundTimer, swipe=null, suppressClick=false, frame=0;
  const reduced=()=>!allowed||media.matches;
  const ru=()=>document.documentElement.lang!=='en';
  const mood=tr=>tr?.image==='japan'?'blossom':tr?.image==='italy'?'coast':'forest';
  function preferences(){document.documentElement.dataset.motion=reduced()?'off':'on'}
  function setPreference(value){
    allowed=Boolean(value);
    Store.setPref('motion',allowed?'on':'off');
    preferences();
    if(reduced()){
      document.getAnimations?.().filter(a=>a.id==='travelsplit-page'||a.id==='travelsplit-caption').forEach(a=>a.cancel());
      endSwipe();
    }
  }
  function settings(){return `<div class="motion-settings"><div><strong>${ru()?'Живой интерфейс':'Living interface'}</strong><p>${media.matches?(ru()?'Движение отключено настройками устройства.':'Motion is reduced by your device settings.'):(ru()?'Плавные переходы и движение природных деталей.':'Smooth transitions and floating botanical details.')}</p></div><button class="motion-switch" type="button" role="switch" aria-label="${ru()?'Анимации интерфейса':'Interface animations'}" aria-checked="${allowed}" data-motion-toggle><span></span></button></div>`}
  function offset(index,selected,count){let d=(index-selected+count)%count;if(d>count/2)d-=count;return d}
  function sync(background=true,direction=1){
    const hero=document.querySelector('.hero');if(!hero)return;
    const options=heroTrips(),n=options.length;slide=n?((slide%n)+n)%n:0;
    const tr=options[slide];document.documentElement.dataset.scene=mood(tr);
    hero.dataset.scene=mood(tr);
    if(n>1)hero.tabIndex=0;
    document.querySelectorAll('.journey-card').forEach((card,i)=>{
      const active=i===slide, d=n===2&&!active?(background?-direction:1):offset(i,slide,n);
      const visible=Math.abs(d)<=1;
      card.dataset.slot=String(Math.max(-2,Math.min(2,d)));
      card.style.zIndex=String(5-Math.min(2,Math.abs(d)));
      card.setAttribute('aria-current',String(active));card.tabIndex=active?0:-1;
      card.setAttribute('aria-hidden',String(!visible));
      const trip=options[i],name=local(trip.name);
      card.setAttribute('aria-label',active
        ? `${ru()?'Открыть':'Open'} ${name} · ${t(trip.status)} · ${range(trip)}`
        : `${ru()?'Выбрать':'Select'} ${name}`);
    });
    document.querySelectorAll('.journey-dots button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===slide)));
    document.querySelectorAll('.carousel-controls button').forEach(b=>b.disabled=n<2);
    const count=hero.querySelector('.carousel-count');if(count)count.textContent=journeyCount(slide,n);
    if(tr){
      const src=`assets/${tr.image==='mountains'?'forest-canopy':tr.image||'forest-canopy'}.jpg`;
      const photo=hero.querySelector('.photo-front:not(.journey-bg-out)');
      if(background&&lastSource&&lastSource!==src&&!reduced()){
        clearTimeout(backgroundTimer);hero.querySelectorAll('.journey-bg-out').forEach(el=>el.remove());
        const previous=photo.cloneNode();previous.classList.add('journey-bg-out');previous.alt='';previous.removeAttribute('fetchpriority');
        photo.parentElement.insertBefore(previous,photo.nextSibling);
        requestAnimationFrame(()=>previous.classList.add('leaving'));
        backgroundTimer=setTimeout(()=>previous.remove(),850);
      }
      if(photo.getAttribute('src')!==src)photo.src=src;
      lastSource=src;
    }
  }
  function shift(direction){const n=heroTrips().length;if(n<2)return;select((slide+direction+n)%n,direction)}
  function select(index,direction){
    const options=heroTrips();
    if(!Number.isInteger(index)||index<0||index>=options.length||index===slide)return;
    const travel=direction??Math.sign(offset(index,slide,options.length));
    const hadCardFocus=document.activeElement?.classList.contains('journey-card');
    slide=index;sync(true,travel);
    const selected=document.querySelector('.journey-card[data-slot="0"]');
    if(hadCardFocus)selected?.focus({preventScroll:true});
    const caption=selected?.querySelector('.journey-card-caption');
    if(!reduced()&&caption?.animate){
      caption.getAnimations().forEach(animation=>animation.cancel());
      caption.animate(
        [{opacity:.2,transform:`translate3d(${travel*20}px,12px,0)`},{opacity:1,transform:'none'}],
        {duration:510,easing:'cubic-bezier(.2,.76,.24,1)'}
      ).id='travelsplit-caption';
    }
    const status=document.querySelector('#journey-status');if(status)status.textContent=`${local(options[slide].name)} · ${range(options[slide])}`;
  }
  function enterPage(focus=false,direction=0){const main=document.querySelector('#main');
    const page=main?.querySelector('.page');
    if(!reduced()&&page?.animate){
      page.getAnimations?.().filter(animation=>animation.id==='travelsplit-page').forEach(animation=>animation.cancel());
      const entrance=page.animate(
        [{opacity:.25,transform:`translate3d(${direction*18}px,8px,0)`},{opacity:1,transform:'none'}],
        {duration:350,easing:'cubic-bezier(.2,.76,.24,1)'}
      );
      entrance.id='travelsplit-page';
    }
    if(focus)main?.focus({preventScroll:true});
  }
  function mount(){preferences();sync(false);
    const hero=document.querySelector('.hero');if(hero&&!hero.querySelector('#journey-status')){const status=document.createElement('span');status.id='journey-status';status.className='visually-hidden';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');hero.append(status)}
  }
  document.addEventListener('click',e=>{
    const toggle=e.target.closest('[data-motion-toggle]');
    if(toggle){e.preventDefault();e.stopImmediatePropagation();setPreference(!allowed);toggle.setAttribute('aria-checked',String(allowed));return}
    const card=e.target.closest('[data-journey-index]');if(!card)return;
    e.preventDefault();e.stopImmediatePropagation();if(suppressClick){suppressClick=false;return}
    const index=Number(card.dataset.journeyIndex);
    if(index===slide&&card.classList.contains('journey-card')){const tr=heroTrip();if(tr)tripDetail(tr.id)}else select(index);
  },true);
  document.addEventListener('keydown',e=>{
    if(!e.target.closest('.hero')||document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();shift(e.key==='ArrowRight'?1:-1)}
  });
  document.addEventListener('pointerdown',e=>{
    const deck=e.target.closest('.journey-deck');if(!deck||e.button!==0||e.isPrimary===false||heroTrips().length<2)return;
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY,deck};
  });
  function endSwipe(){
    if(swipe){
      swipe.deck.style?.removeProperty('--journey-drag');
      if(swipe.deck.dataset)delete swipe.deck.dataset.dragging;
    }
    swipe=null;
  }
  document.addEventListener('pointerup',e=>{
    if(!swipe||e.pointerId!==swipe.id)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;endSwipe();
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6){suppressClick=true;shift(dx<0?1:-1);setTimeout(()=>suppressClick=false,400)}
  });
  document.addEventListener('pointercancel',endSwipe);
  document.addEventListener('pointermove',e=>{
    if(reduced())return;
    if(swipe?.id===e.pointerId){
      const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
      if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){
        swipe.deck.dataset.dragging='';
        swipe.deck.style.setProperty('--journey-drag',`${Math.max(-42,Math.min(42,dx*.28))}px`);
      }
    }
    if(e.pointerType!=='mouse'||frame)return;
    const hero=e.target.closest('.hero');if(!hero)return;
    frame=requestAnimationFrame(()=>{frame=0;if(!hero.isConnected)return;const r=hero.getBoundingClientRect();hero.style.setProperty('--pointer-x',`${((e.clientX-r.left)/r.width-.5)*10}px`);hero.style.setProperty('--pointer-y',`${((e.clientY-r.top)/r.height-.5)*7}px`)});
  });
  document.addEventListener('visibilitychange',()=>document.documentElement.dataset.paused=document.hidden?'true':'false');
  media.addEventListener?.('change',()=>{preferences();if(reduced())endSwipe()});
  return {mount,shift,select,enterPage,settings,offset,reduced,preference:()=>allowed,setPreference};
})();
globalThis.JourneyMotion=JourneyMotion;
