import { useState } from 'react';
import { computeInitials, createTelegramLink, type User } from './auth';
import Dialog from './Dialog';

type Props = { user: User; tripsCount?: number; onClose: () => void; onLogout: () => Promise<void> };

export default function ProfileMenu({ user, tripsCount, onClose, onLogout }: Props) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function perform(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await action(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Запрос не удался.'); }
    finally { setBusy(false); }
  }

  return <Dialog title="Профиль путешественника" onClose={onClose}>
    <div className="profile-menu-head">
      <span className="profile-menu-avatar" style={{ background: user.avatarBg }}>{computeInitials(user.name)}</span>
      <div className="profile-menu-meta"><strong>{user.name}</strong><span>@{user.username}</span><span>{user.email}</span></div>
    </div>
    {tripsCount !== undefined && <p className="workspace-note">Поездок в этом браузере: {tripsCount}</p>}
    <div className="workspace-actions">
      <button className="button button-wine" disabled={busy} onClick={() => void perform(async () => setCode((await createTelegramLink()).code))}>Привязать Telegram</button>
      <button className="button button-outline" disabled={busy} onClick={() => void perform(onLogout)}>Выйти</button>
    </div>
    {code && <div className="workspace-note"><p>Отправьте эту команду боту TravelSplit в личном чате. Код действует 10 минут и используется один раз.</p><code style={{ overflowWrap: 'anywhere' }}>/link {code}</code></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </Dialog>;
}
