import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AuthForm, { type AuthMode } from './AuthForm';
import LandingFeatures from './LandingFeatures';
import { getInitialUser, loginDemo, type User } from './auth';
import ridge from './assets/landing/ridge.webp';
import './auth.css';
import './auth-entry.css';

const stops = [
  { x: 38, y: 72.4, title: 'Старт', text: 'Место встречи' },
  { x: 51, y: 67, title: 'У озера', text: 'Остановка в плане дня' },
  { x: 60, y: 39, title: 'Перевал', text: 'Напоминание о выходе' },
];

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function AccountDialog({ mode, onClose, onSuccess }: { mode: AuthMode; onClose: () => void; onSuccess: (user: User) => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current!;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialog} className="auth-landing-dialog" aria-labelledby="auth-title" onCancel={event => {
    event.preventDefault();
    onClose();
  }} onClick={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <div className="auth-dialog-layout">
      <div className="auth-dialog-cover" aria-hidden="true" />
      <div className="auth-dialog-content">
        <button type="button" className="auth-dialog-close" aria-label="Закрыть" onClick={onClose}>×</button>
        <AuthForm initialTab={mode} onSuccess={async user => {
          if (!reduceMotion() && dialog.current?.open) {
            await dialog.current.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 180, easing: 'ease-in', fill: 'forwards',
            }).finished.catch(() => undefined);
          }
          await onSuccess(user);
        }} />
      </div>
    </div>
  </dialog>;
}

function AuthLanding({ onSuccess }: { onSuccess: (user: User) => Promise<void> }) {
  const [mode, setMode] = useState<AuthMode | null>(null);
  const [stopIndex, setStopIndex] = useState<number | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState('');
  const main = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const section = main.current;
    if (!section || reduceMotion() || CSS.supports('animation-timeline', 'view()') || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.toggleAttribute('data-visible', entry.isIntersecting);
      }
    }, { threshold: .12 });
    section.dataset.reveal = 'true';
    section.querySelectorAll('[data-landing-reveal]').forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  async function enterDemo() {
    if (demoBusy) return;
    setDemoBusy(true);
    setDemoError('');
    try { await onSuccess(await loginDemo()); }
    catch (error) {
      setDemoError(error instanceof Error ? error.message : 'Не удалось войти в демо.');
      setDemoBusy(false);
    }
  }

  return <div className="auth-gateway">
    <header className="auth-landing-header">
      <nav className="auth-landing-actions" aria-label="Аккаунт">
        <button type="button" className="auth-account-link" disabled={demoBusy} onClick={() => setMode('register')}>Регистрация</button>
        <button type="button" className="auth-account-link" disabled={demoBusy} onClick={() => setMode('login')}>Войти</button>
        <button type="button" className="auth-filled auth-demo-entry" disabled={demoBusy} onClick={() => void enterDemo()}>
          {demoBusy ? 'Открываем демо…' : 'Войти в демо'}
        </button>
      </nav>
      {demoError && <p className="auth-demo-error" role="alert">{demoError}</p>}
    </header>
    <main ref={main}>
      <section className="auth-landscape" aria-labelledby="landing-title">
        <div className="auth-landscape-title">
          <h1 id="landing-title">Travel<span>Split</span></h1>
        </div>
        <div className="auth-mountain-scene">
          <img className="auth-landscape-image" src={ridge} alt="" fetchPriority="high" />
          <svg className="auth-route-line" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
            <path d="M380 724C401 711 406 728 429 716S487 713 510 670C539 618 484 620 502 580S568 543 575 500S558 479 566 443S594 424 600 390"
              vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="auth-route-stops" role="group" aria-label="Точки примерного маршрута">
            {stops.map(({ x, y, title, text }, index) => <button
              key={title} className="auth-route-stop" type="button" aria-label={title} aria-pressed={stopIndex === index}
              aria-describedby={stopIndex === index ? `route-stop-${index}` : undefined}
              style={{ left: `${x}%`, top: `${y}%` }} onClick={() => setStopIndex(stopIndex === index ? null : index)}
            >
              <span className="auth-route-marker" aria-hidden="true" />
              <span className="auth-route-label">{title}</span>
              {stopIndex === index && <span className="auth-route-hint" id={`route-stop-${index}`}>{text}</span>}
            </button>)}
          </div>
        </div>
        <div className="auth-hero-meta">
          <div className="auth-hero-intro">
            <p>Планируйте поездки с друзьями, храните билеты и делите расходы.</p>
            <a className="auth-scroll-link" href="#features">Что умеет TravelSplit <span aria-hidden="true">↓</span></a>
          </div>
        </div>
      </section>
      <LandingFeatures />
      <section className="auth-landing-end auth-landing-wrap" aria-labelledby="landing-end-title" data-landing-reveal>
        <h2 id="landing-end-title">Готовы спланировать поездку?</h2>
        <button type="button" className="auth-filled" onClick={() => setMode('register')}>Создать аккаунт <span aria-hidden="true">↗</span></button>
      </section>
    </main>
    {mode && <AccountDialog mode={mode} onClose={() => setMode(null)} onSuccess={onSuccess} />}
  </div>;
}

export async function requireAccount(root: HTMLElement): Promise<{ account: User; justSignedIn: boolean }> {
  const account = await getInitialUser(AbortSignal.timeout(4000)).catch(() => null);
  if (account) return { account, justSignedIn: false };

  const landing = createRoot(root);
  return new Promise(resolve => {
    landing.render(<AuthLanding onSuccess={async user => {
      landing.unmount();
      window.scrollTo(0, 0);
      if (location.hash === '#features') history.replaceState(null, '', location.pathname + location.search);
      resolve({ account: user, justSignedIn: true });
    }} />);
  });
}
