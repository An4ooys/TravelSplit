import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import MargoAtmosphere from './MargoAtmosphere';
import { applyMargoAppearance, loadCompactSidebar, loadMargoAppearance, saveCompactSidebar, saveMargoAppearance,
  type ColorMode, type MargoAppearance } from './margoAppearance';
import './margo-shell.css';

export type ChromeSlots = {
  toggle: HTMLElement;
  mobileToggle: HTMLElement;
  appearance: HTMLElement;
  drawer: HTMLDialogElement;
  drawerHeading: HTMLElement;
};

type Props = {
  slots: ChromeSlots;
  mode: ColorMode;
  en: boolean;
  setMode: (mode: ColorMode) => void;
  getMotion: () => boolean;
  setMotion: (allowed: boolean) => void;
};

function PanelIcon({ desktop }: { desktop: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    {desktop ? <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16m4-4 4-4-4-4" /></>
      : <path d="M4 6h16M4 12h16M4 18h11" strokeLinecap="round" />}
  </svg>;
}

function AtmosphereButton({ en, onClick }: { en: boolean; onClick: () => void }) {
  const label = en ? 'Atmosphere' : 'Атмосфера';
  return <button type="button" className="margo-atmosphere-trigger" title={label} aria-haspopup="dialog" onClick={onClick}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" /><path d="M4 13h16M7 13a5 5 0 0 1 10 0m-5-7v2m-4 .5 1.3 1m6.7-1-1.3 1M8 17h8" strokeLinecap="round" />
    </svg>
    <span>{label}</span>
  </button>;
}

export default function MargoChrome({ slots, mode, en, setMode, getMotion, setMotion }: Props) {
  const [compact, setCompact] = useState(loadCompactSidebar);
  const [appearance, setAppearance] = useState(loadMargoAppearance);
  const [editorOpen, setEditorOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 1001px)').matches);
  const previewMode = useRef<ColorMode | null>(null);
  const root = document.documentElement;
  const tr = (ru: string, english: string) => en ? english : ru;
  const toggleLabel = desktop
    ? compact ? tr('Развернуть панель', 'Expand sidebar') : tr('Свернуть панель', 'Collapse sidebar')
    : tr('Открыть меню', 'Open navigation');

  useLayoutEffect(() => {
    root.dataset.margoSidebar = compact ? 'compact' : 'expanded';
  }, [compact, root]);

  useLayoutEffect(() => {
    if (!editorOpen) applyMargoAppearance(root, appearance, mode);
  }, [appearance, editorOpen, mode, root]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1001px)');
    const resize = () => {
      setDesktop(media.matches);
      if (media.matches) slots.drawer.close();
    };
    const close = () => setDrawerOpen(false);
    const click = (event: MouseEvent) => {
      if (event.target === slots.drawer || (event.target instanceof Element && event.target.closest('[data-view]'))) slots.drawer.close();
    };
    media.addEventListener('change', resize);
    slots.drawer.addEventListener('close', close);
    slots.drawer.addEventListener('click', click);
    return () => {
      media.removeEventListener('change', resize);
      slots.drawer.removeEventListener('close', close);
      slots.drawer.removeEventListener('click', click);
    };
  }, [slots]);

  const preview = useCallback((draft: MargoAppearance, colorMode: ColorMode) => {
    previewMode.current = colorMode;
    applyMargoAppearance(root, draft, colorMode);
  }, [root]);

  function openAppearance() {
    if (slots.drawer.open) slots.drawer.close();
    setEditorOpen(true);
  }

  function closeAppearance() {
    previewMode.current = null;
    applyMargoAppearance(root, appearance, mode);
    setEditorOpen(false);
  }

  function toggle() {
    if (desktop) {
      const next = !compact;
      setCompact(next);
      saveCompactSidebar(next);
      return;
    }
    if (!slots.drawer.open) {
      slots.drawer.showModal();
      setDrawerOpen(true);
    }
  }

  return <>
    {createPortal(<button type="button" className="margo-panel-toggle" onClick={toggle} title={toggleLabel} aria-label={toggleLabel}
      aria-expanded={desktop ? !compact : drawerOpen} aria-controls={desktop ? 'desktop-nav' : 'margo-mobile-drawer'}>
      <PanelIcon desktop={desktop} />
    </button>, desktop ? slots.toggle : slots.mobileToggle)}
    {createPortal(<AtmosphereButton en={en} onClick={openAppearance} />, slots.appearance)}
    {createPortal(<>
      <div className="margo-drawer-title">
        <h2 id="margo-drawer-title">{tr('Меню', 'Menu')}</h2>
        <button type="button" className="margo-close-button" onClick={() => slots.drawer.close()}
          aria-label={tr('Закрыть меню', 'Close navigation')}>×</button>
      </div>
      <AtmosphereButton en={en} onClick={openAppearance} />
    </>, slots.drawerHeading)}
    {editorOpen && <MargoAtmosphere initial={appearance} initialMode={previewMode.current || mode} initialMotion={getMotion()}
      en={en} onPreview={preview} onClose={closeAppearance} onApply={(draft, colorMode, motion) => {
        if (!saveMargoAppearance(draft)) return false;
        setAppearance(draft);
        setMode(colorMode);
        setMotion(motion);
        previewMode.current = null;
        setEditorOpen(false);
        return true;
      }} />}
  </>;
}
