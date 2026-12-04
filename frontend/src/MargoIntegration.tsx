import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import ProfileMenu from './ProfileMenu';
import NotificationBell from './components/NotificationBell';
import NotificationSettingsModal from './components/NotificationSettingsModal';
import TripReminders from './TripReminders';
import { TripItinerary } from './TripItinerary';
import MargoChrome, { type ChromeSlots } from './MargoChrome';
import type { ColorMode } from './margoAppearance';
import { getSampleTrips, logoutToLanding, type User } from './auth';
import './notifications.css';
import './auth.css';
import './margo-integration.css';

type TripInfo = { id: string; place: string; timeZone: string };
type MargoInterface = {
  language: 'ru' | 'en';
  theme: ColorMode;
  setAccount: (account: User, sampleTrips: readonly string[]) => void;
  canUseNotifications: () => boolean;
  enableDemoNotifications: (enabled: boolean) => void;
  getTrip: (id: string) => TripInfo | null;
  openTarget: (tripId: string, targetType: string, targetId: string) => boolean;
  setColorMode: (mode: ColorMode) => void;
  getMotion: () => boolean;
  setMotion: (allowed: boolean) => void;
  toast: (message: string) => void;
};

declare global {
  interface Window {
    TravelSplitMargo: MargoInterface;
    travelSplitSkipServiceWorker?: boolean;
  }
}

function Reminders({ trip, username, targetId, en }: {
  trip: TripInfo; username: string; targetId?: string; en: boolean;
}) {
  const [showSettings, setShowSettings] = useState(false);
  return <div className="margo-reminder-form">
    {showSettings
      ? <NotificationSettingsModal key={trip.id} isOpen inline onClose={() => setShowSettings(false)} tripId={trip.id} currentUserId={username} />
      : <>
        <button type="button" className="ghost" onClick={() => setShowSettings(true)}>{en ? 'Reminder settings' : 'Настроить уведомления'}</button>
        <TripReminders trip={trip} username={username} targetId={targetId} />
      </>}
  </div>;
}

function AccountControls({ host, controls, chrome, account }: {
  host: MargoInterface; controls: HTMLElement; chrome: ChromeSlots; account: User;
}) {
  const [showAccount, setShowAccount] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [, refresh] = useState(0);

  useEffect(() => {
    const update = () => refresh(value => value + 1);
    const modal = document.getElementById('modal');
    window.addEventListener('travelsplit:ui', update);
    modal?.addEventListener('close', update);
    return () => {
      window.removeEventListener('travelsplit:ui', update);
      modal?.removeEventListener('close', update);
    };
  }, [host]);

  const username = account.username;
  const en = host.language === 'en';
  const profileSlot = document.querySelector<HTMLElement>('#modal[open] [data-margo-profile]');
  const reminderSlot = document.querySelector<HTMLElement>('#modal[open] [data-margo-reminders]');
  const itinerarySlot = document.querySelector<HTMLElement>('#modal[open] [data-margo-itinerary]');
  const itineraryTrip = itinerarySlot?.dataset.tripId && itinerarySlot.dataset.start && itinerarySlot.dataset.end
    ? {
        id: itinerarySlot.dataset.tripId,
        start: itinerarySlot.dataset.start,
        end: itinerarySlot.dataset.end,
      }
    : null;
  const trip = reminderSlot?.dataset.tripId && host.getTrip(reminderSlot.dataset.tripId);
  const buttonText = en ? 'Manage account' : 'Управление аккаунтом';
  const logoutLabel = en ? 'Sign out' : 'Выйти';

  async function signOut() {
    if (leaving) return;
    setLeaving(true);
    try { await logoutToLanding(); }
    catch {
      setLeaving(false);
      host.toast(en ? 'Could not sign out. Try again.' : 'Не удалось выйти. Попробуйте ещё раз.');
    }
  }

  return <>
    <MargoChrome slots={chrome} mode={host.theme} en={en} setMode={host.setColorMode} getMotion={host.getMotion} setMotion={host.setMotion} />
    {createPortal(<>
      {host.canUseNotifications() && <NotificationBell key={username} currentUserId={username} onToast={host.toast}
        onNavigateToSection={(targetType, targetId, tripId) => {
          if (!tripId || !host.openTarget(tripId, targetType, targetId)) {
            host.toast(en ? 'This trip is unavailable in this workspace.' : 'Поездка из уведомления отсутствует в этом рабочем пространстве.');
          }
        }} />}
      <button className="margo-sign-out" type="button" aria-label={logoutLabel} title={logoutLabel}
        disabled={leaving} onClick={() => void signOut()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5H5v14h6m4-11 4 4-4 4m4-4H9" />
        </svg>
        <span>{logoutLabel}</span>
      </button>
    </>, controls)}
    {profileSlot && createPortal(<div className="margo-profile-links">
      <button type="button" className="ghost" onClick={() => setShowAccount(true)}>{buttonText}</button>
      <a href="/journal">{en ? 'Previous journal' : 'Прежний журнал'}</a>
    </div>, profileSlot)}
    {reminderSlot && trip && host.canUseNotifications() && createPortal(
      <Reminders trip={trip} username={username} en={en} targetId={reminderSlot.dataset.targetId} />,
      reminderSlot,
    )}
    {itinerarySlot && itineraryTrip && createPortal(
      <TripItinerary trip={itineraryTrip} compact />,
      itinerarySlot,
    )}
    {showAccount && <ProfileMenu user={account} onClose={() => setShowAccount(false)} onLogout={logoutToLanding} />}
  </>;
}

export function mountMargo(root: HTMLElement, controls: HTMLElement, chrome: ChromeSlots, account: User) {
  const host = window.TravelSplitMargo;
  host.enableDemoNotifications(import.meta.env.VITE_DEMO_NOTIFICATIONS === 'true');
  host.setAccount(account, getSampleTrips(account));
  createRoot(root).render(<AccountControls host={host} controls={controls} chrome={chrome} account={account} />);
}
