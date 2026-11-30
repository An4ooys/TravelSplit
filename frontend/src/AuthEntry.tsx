import { createRoot } from 'react-dom/client';
import AuthForm from './AuthForm';
import { getInitialUser, type User } from './auth';
import './auth.css';
import './auth-entry.css';

export async function requireAccount(root: HTMLElement): Promise<User> {
  const account = await getInitialUser(AbortSignal.timeout(4000)).catch(() => null);
  if (account) return account;

  const login = createRoot(root);
  return new Promise(resolve => {
    login.render(
      <main className="auth-gateway">
        <header className="auth-landscape">
          <div className="auth-landscape-image" aria-hidden="true" />
          <div className="auth-landscape-title">
            <h1>TravelSplit</h1>
            <p>Планы, билеты и расходы вашей компании.</p>
          </div>
          <button className="auth-scroll-link" type="button" aria-label="Перейти к форме входа" onClick={() => {
            const form = document.getElementById('sign-in');
            form?.focus({ preventScroll: true });
            form?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
          }}>↓</button>
        </header>
        <AuthForm onSuccess={async user => {
          const gateway = root.querySelector<HTMLElement>('.auth-gateway');
          if (!matchMedia('(prefers-reduced-motion: reduce)').matches && gateway?.animate) {
            await gateway.animate(
              [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }],
              { duration: 230, easing: 'ease-in', fill: 'forwards' },
            ).finished.catch(() => undefined);
          }
          login.unmount();
          window.scrollTo(0, 0);
          resolve(user);
        }} />
      </main>,
    );
  });
}
