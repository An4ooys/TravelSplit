import { useState, type FormEvent } from 'react';
import {
  AVATAR_PALETTE,
  computeInitials,
  loginDemo,
  loginUser,
  registerUser,
  type User,
} from './auth';

export type AuthMode = 'login' | 'register';

type Props = {
  initialTab: AuthMode;
  onSuccess: (user: User) => Promise<void>;
};

export default function AuthForm({ initialTab, onSuccess }: Props) {
  const [tab, setTab] = useState(initialTab);

  // Login form state
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regColor, setRegColor] = useState(AVATAR_PALETTE[0].color);

  // Feedback state
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleTabChange(nextTab: AuthMode) {
    setTab(nextTab);
    setError(null);
  }

  async function handleLoginSubmit(event: FormEvent) {
    event.preventDefault();
    await signIn(() => loginUser(loginId, loginPassword));
  }

  async function signIn(request: () => Promise<User>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const user = await request();
      await onSuccess(user);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Не удалось войти. Пожалуйста, проверьте данные.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const user = await registerUser({
        name: regName,
        username: regUsername,
        email: regEmail,
        password: regPassword,
        avatarBg: regColor,
      });
      await onSuccess(user);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Не удалось зарегистрироваться. Пожалуйста, проверьте введённые данные.');
      }
    } finally {
      setBusy(false);
    }
  }

  const previewInitials = computeInitials(regName || 'П');

  return (
    <section className="auth-panel" id="sign-in" aria-labelledby="auth-title" tabIndex={-1}>
      <div className="auth-inner">
        <div className="auth-header">
          <div>
            <h2 id="auth-title">
              {tab === 'login' ? 'Вход в аккаунт' : 'Регистрация'}
            </h2>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="auth-tabs" role="group" aria-label="Режим авторизации">
          <button
            type="button"
            disabled={busy}
            aria-pressed={tab === 'login'}
            className={`auth-tab-btn ${tab === 'login' ? 'active' : ''}`}
            onClick={() => handleTabChange('login')}
          >
            Вход
          </button>
          <button
            type="button"
            disabled={busy}
            aria-pressed={tab === 'register'}
            className={`auth-tab-btn ${tab === 'register' ? 'active' : ''}`}
            onClick={() => handleTabChange('register')}
          >
            Создать аккаунт
          </button>
        </div>

        {/* Error alert */}
        {error && (
          <div className="auth-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {/* Login Tab Content */}
        {tab === 'login' ? (
          <div>
            <form className="auth-form" onSubmit={handleLoginSubmit} aria-busy={busy}>
              <div className="form-group">
                <label htmlFor="login-username">Имя пользователя или email</label>
                <div className="input-wrap">
                  <input
                    id="login-username"
                    className="form-input"
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="login-password">Пароль</label>
                <div className="input-wrap">
                  <input
                    id="login-password"
                    className="form-input"
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                  >
                    {showLoginPassword ? 'Скрыть' : 'Показать'}
                  </button>
                </div>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={busy}>
                <span>{busy ? 'Входим…' : 'Войти в TravelSplit'}</span>
                <span aria-hidden="true">→</span>
              </button>
            </form>
            <button type="button" className="auth-form-demo" disabled={busy} onClick={() => void signIn(loginDemo)}>
              Войти в демо без пароля <span aria-hidden="true">↗</span>
            </button>
          </div>
        ) : (
          /* Register Tab Content */
          <form className="auth-form" onSubmit={handleRegisterSubmit} aria-busy={busy}>
            {/* Avatar preview with custom initials & color selection */}
            <div className="form-group">
              <label>Ваш аватар и цвет</label>
              <div className="avatar-builder">
                <div
                  className="avatar-preview-circle"
                  style={{ backgroundColor: regColor }}
                  aria-label={`Превью аватара с инициалами ${previewInitials}`}
                >
                  {previewInitials}
                </div>
                <div className="avatar-colors">
                  {AVATAR_PALETTE.map((pal) => (
                    <button
                      key={pal.id}
                      type="button"
                      className={`color-swatch ${regColor === pal.color ? 'active' : ''}`}
                      style={{ backgroundColor: pal.color }}
                      title={pal.name}
                      onClick={() => setRegColor(pal.color)}
                    />
                  ))}
                </div>
              </div>
              <span className="form-helper">
                Инициалы формируются автоматически из вашего имени
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="reg-name">Ваше имя</label>
              <input
                id="reg-name"
                className="form-input"
                type="text"
                placeholder="Например, Алексей Смирнов"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-username">Имя пользователя (username)</label>
              <div className="input-wrap">
                <input
                  id="reg-username"
                  className="form-input"
                  type="text"
                  placeholder="alex (будет @alex)"
                  value={regUsername}
                  onChange={(e) =>
                    setRegUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''))
                  }
                  required
                />
              </div>
              <span className="form-helper">
                Используется для приглашения в команды и поездки
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="reg-email">Электронная почта</label>
              <input
                id="reg-email"
                className="form-input"
                type="email"
                placeholder="name@example.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">Пароль</label>
              <div className="input-wrap">
                <input
                  id="reg-password"
                  className="form-input"
                  type={showRegPassword ? 'text' : 'password'}
                  required minLength={8} autoComplete="new-password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                >
                  {showRegPassword ? 'Скрыть' : 'Показать'}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={busy}>
              <span>{busy ? 'Создаём аккаунт…' : 'Создать аккаунт'}</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
