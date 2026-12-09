import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import ColorPicker from './ColorPicker';
import { contrast } from './colors';
import { backgroundArtwork, backgroundOptions, defaults, legibleText, mobileBackgroundArtwork, mobileBackgroundGroups,
  paletteFields, presets, type ColorMode, type FontChoice, type MargoAppearance, type MobileBackground } from './margoAppearance';
import './margo-atmosphere.css';

const tabs = [
  { id: 'palette', ru: 'Палитра', en: 'Palette' },
  { id: 'background', ru: 'Фон', en: 'Background' },
  { id: 'text', ru: 'Текст', en: 'Text' },
] as const;
const fieldNames = {
  background: ['Фон страницы', 'Page background'], surface: ['Карточки', 'Cards'],
  navigation: ['Панель', 'Sidebar'], accent: ['Акцент', 'Accent'], text: ['Текст', 'Text'],
};
const fontChoices = [
  { id: 'default', ru: 'Исходный', en: 'Original' },
  { id: 'system', ru: 'Системный', en: 'System' },
  { id: 'serif', ru: 'С засечками', en: 'Serif' },
] as const;

type Props = {
  initial: MargoAppearance;
  initialMode: ColorMode;
  initialMotion: boolean;
  en: boolean;
  onPreview: (draft: MargoAppearance, mode: ColorMode) => void;
  onApply: (draft: MargoAppearance, mode: ColorMode, motion: boolean) => boolean;
  onClose: () => void;
};

export default function MargoAtmosphere({ initial, initialMode, initialMotion, en, onPreview, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(initial);
  const [mode, setMode] = useState(initialMode);
  const [tab, setTab] = useState<typeof tabs[number]['id']>('palette');
  const [motion, setMotion] = useState(initialMotion);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const tabButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const colors = draft.palettes[mode] || presets[0][mode];
  const palette = { ...colors, background: draft.backgroundColors[mode] || colors.background };
  const lowContrast = Boolean((draft.palettes[mode] || draft.backgroundColors[mode]) && [palette.background, palette.surface, palette.navigation]
    .some(background => contrast(palette.text, background) < 4.5));
  const tr = (ru: string, english: string) => en ? english : ru;
  const textFont = draft.bodyFont;
  const headingFont = draft.headingFont;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const activePreset = presets.find(preset => (['light', 'dark'] as const).every(key =>
    preset.id === 'forest' ? !draft.palettes[key] : paletteFields.every(field => draft.palettes[key]?.[field] === preset[key][field])));

  useLayoutEffect(() => {
    const element = dialog.current!;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  useLayoutEffect(() => { onPreview(draft, mode); }, [draft, mode, onPreview]);

  function selectTab(event: KeyboardEvent, index: number) {
    let next: number;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    setTab(tabs[next].id);
    tabButtons.current[next]?.focus();
  }

  function chooseFont(field: 'bodyFont' | 'headingFont', value: FontChoice) {
    setDraft(previous => ({ ...previous, [field]: value }));
  }

  const preview = {
    '--preview-bg': palette.background, '--preview-surface': palette.surface, '--preview-panel': palette.navigation,
    '--preview-ink': legibleText(palette.text, palette.surface),
    '--preview-accent': palette.accent, '--preview-action': legibleText(palette.text, palette.accent),
    '--preview-artwork': backgroundArtwork(draft.background),
    '--preview-mobile-artwork': mobileBackgroundArtwork(draft.mobileBackground),
  } as CSSProperties;

  return <dialog id="margo-atmosphere" ref={dialog} aria-labelledby="margo-atmosphere-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="margo-atmosphere-inner">
      <header className="margo-atmosphere-header">
        <h2 id="margo-atmosphere-title">{tr('Атмосфера', 'Atmosphere')}</h2>
        <button className="margo-close-button" type="button" aria-label={tr('Закрыть', 'Close')} onClick={onClose}>×</button>
      </header>

      <div className="margo-atmosphere-meta">
        <div className="margo-atmosphere-tabs" role="tablist" aria-label={tr('Разделы оформления', 'Appearance sections')}>
          {tabs.map((item, index) => <button key={item.id} type="button" role="tab" id={`margo-atmosphere-tab-${item.id}`}
            ref={element => { tabButtons.current[index] = element; }}
            aria-selected={tab === item.id} aria-controls={`margo-atmosphere-panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1}
            onClick={() => setTab(item.id)} onKeyDown={event => selectTab(event, index)}>{item[en ? 'en' : 'ru']}</button>)}
        </div>
        <div className="margo-mode-select" role="group" aria-label={tr('Тема для настройки', 'Theme to edit')}>
          <button type="button" aria-pressed={mode === 'light'} onClick={() => setMode('light')}>{tr('Светлая', 'Light')}</button>
          <button type="button" aria-pressed={mode === 'dark'} onClick={() => setMode('dark')}>{tr('Тёмная', 'Dark')}</button>
        </div>
      </div>

      <div className="margo-atmosphere-content">
        <section className="margo-atmosphere-panel" role="tabpanel" tabIndex={0} key={tab}
          id={`margo-atmosphere-panel-${tab}`} aria-labelledby={`margo-atmosphere-tab-${tab}`}>
          {tab === 'palette' && <>
            <div className="margo-preset-grid" role="group" aria-label={tr('Готовые палитры', 'Color presets')}>
              {presets.map(preset => <button key={preset.id} type="button" aria-pressed={activePreset?.id === preset.id}
                onClick={() => setDraft(previous => ({
                  ...previous,
                  palettes: preset.id === 'forest' ? { light: null, dark: null } : { light: preset.light, dark: preset.dark },
                }))}>
                <span className="margo-preset-swatches" aria-hidden="true">{(['background', 'navigation', 'accent'] as const).map(field =>
                  <span key={field} style={{ background: preset[mode][field] }} />)}</span>
                {preset[en ? 'en' : 'ru']}
              </button>)}
            </div>
            <div className="margo-color-grid" key={mode}>
              {paletteFields.filter(field => field !== 'background').map(field => <ColorPicker key={field} label={fieldNames[field][en ? 1 : 0]} value={colors[field]}
                en={en} onChange={value => setDraft(previous => ({
                  ...previous,
                  palettes: { ...previous.palettes, [mode]: { ...(previous.palettes[mode] || presets[0][mode]), [field]: value } },
                }))} />)}
            </div>
            {lowContrast && <p className="margo-atmosphere-note" role="status">{tr('На некоторых поверхностях используется более контрастный цвет текста.', 'Some surfaces use a higher-contrast text color.')}</p>}
          </>}
          {tab === 'background' && <>
            <div className="margo-color-grid margo-background-color">
              <ColorPicker label={fieldNames.background[en ? 1 : 0]} value={palette.background} onChange={value =>
                setDraft(previous => ({ ...previous, backgroundColors: { ...previous.backgroundColors, [mode]: value } }))} />
              {draft.backgroundColors[mode] && <button className="ghost" type="button" onClick={() =>
                setDraft(previous => ({ ...previous, backgroundColors: { ...previous.backgroundColors, [mode]: null } }))
              }>{tr('Цвет из палитры', 'Use palette color')}</button>}
            </div>
            <label className="margo-font margo-mobile-background">
              {tr('Фон для телефона', 'Phone background')}
              <select value={draft.mobileBackground ?? ''} onChange={event => {
                const mobileBackground = (event.target.value || null) as MobileBackground | null;
                setDraft(previous => ({ ...previous, mobileBackground }));
              }}>
                <option value="">{tr('Как на компьютере', 'Same as desktop')}</option>
                {mobileBackgroundGroups.map(group => <optgroup key={group.en} label={group[en ? 'en' : 'ru']}>
                  {group.ids.map(id => <option key={id} value={id}>{group[en ? 'en' : 'ru']} {id}</option>)}
                </optgroup>)}
              </select>
            </label>
            <div className="margo-background-grid" role="group" aria-label={tr('Рисунок фона', 'Background artwork')}>
              {backgroundOptions.map(item => <button key={item.id} type="button" aria-pressed={draft.background === item.id}
                onClick={() => setDraft(previous => ({ ...previous, background: item.id }))}>
                <span className="margo-background-sample" data-pattern={item.id} aria-hidden="true"
                  style={{ backgroundImage: backgroundArtwork(item.id) }} />{item[en ? 'en' : 'ru']}
              </button>)}
            </div>
            {(draft.background !== 'plain' || draft.mobileBackground) && <label className={draft.background === 'plain' ? 'margo-range margo-mobile-range' : 'margo-range'}>
              <span>{tr('Видимость фона', 'Background intensity')}</span><output>{draft.intensity}%</output>
              <input type="range" min={0} max={100} step={5} value={draft.intensity}
                onChange={event => setDraft(previous => ({ ...previous, intensity: event.target.valueAsNumber }))} />
            </label>}
            <label className="margo-motion-setting">
              <input type="checkbox" checked={motion} onChange={event => setMotion(event.target.checked)} />
              <span>{tr('Анимации и переходы', 'Animations and transitions')}</span>
            </label>
            {reduced && <p className="margo-atmosphere-note">{tr('На устройстве включено уменьшение движения.', 'Reduced motion is enabled on this device.')}</p>}
          </>}
          {tab === 'text' && <>
            {([
              ['bodyFont', tr('Основной текст', 'Body text'), textFont],
              ['headingFont', tr('Заголовки', 'Headings'), headingFont],
            ] as const).map(([field, label, value]) => <label className="margo-font" key={field}>
              {label}<select value={value} onChange={event => chooseFont(field, event.target.value as FontChoice)}>
                {fontChoices.map(font => <option key={font.id} value={font.id}>{font[en ? 'en' : 'ru']}</option>)}
              </select>
            </label>)}
          </>}
        </section>

        <div className="margo-atmosphere-preview" data-mobile-artwork={draft.mobileBackground ? "on" : undefined} aria-label={tr('Предпросмотр', 'Preview')} style={preview}>
          <div className="margo-preview-rail" aria-hidden="true"><b>✳</b><i /><i /><i /></div>
          <div className="margo-preview-body">
            <small>{tr('Предпросмотр', 'Preview')}</small>
            <div className="margo-preview-card">
              <strong>{tr('Мои поездки', 'My trips')}</strong>
              <p>{tr('Алтай · 14–20 июня', 'Altai · 14–20 June')}</p>
              <span>{tr('Открыть', 'Open')}</span>
            </div>
          </div>
        </div>
      </div>

      {error && <p className="margo-atmosphere-error" role="alert">{error}</p>}
      <footer className="margo-atmosphere-actions">
        <button type="button" className="ghost" onClick={() => { setDraft(defaults); setMotion(true); setError(''); }}>{tr('Сбросить', 'Reset')}</button>
        <div>
          <button type="button" className="ghost" onClick={onClose}>{tr('Отмена', 'Cancel')}</button>
          <button type="button" className="primary" onClick={() => {
            if (!onApply(draft, mode, motion)) setError(tr('Браузер не смог сохранить настройки.', 'The browser could not save your settings.'));
          }}>{tr('Применить', 'Apply')}</button>
        </div>
      </footer>
    </div>
  </dialog>;
}
