import { contrast, isHexColor, mix, readableOn } from './colors';

export type ColorMode = 'light' | 'dark';
export const paletteFields = ['background', 'surface', 'navigation', 'accent', 'text'] as const;
export type PaletteField = typeof paletteFields[number];
export type Palette = Record<PaletteField, string>;
export type FontChoice = 'default' | 'system' | 'serif';
export const backgroundOptions = [
  { id: 'plain', ru: 'Без окружения', en: 'No artwork' },
  { id: 'forest', ru: 'Лес', en: 'Forest' },
  { id: 'contours', ru: 'Линии рельефа', en: 'Contour lines' },
  { id: 'lily', ru: 'Лилии', en: 'Lilies', file: 'lily.webp' },
  { id: 'blossom', ru: 'Розовый цвет', en: 'Pink blossoms', file: 'blossom.webp' },
  { id: 'dew', ru: 'Утренняя роса', en: 'Morning dew', file: 'dew.webp' },
  { id: 'maple', ru: 'Ветка клёна', en: 'Maple branch', file: 'maple.webp' },
  { id: 'moss', ru: 'Мох и цветы', en: 'Moss and flowers', file: 'moss.webp' },
  { id: 'mushroom', ru: 'Лесные грибы', en: 'Woodland mushrooms', file: 'mushroom.webp' },
  { id: 'quartz', ru: 'Кварц', en: 'Quartz', file: 'quartz.webp' },
  { id: 'alpine', ru: 'Горные цветы', en: 'Alpine flowers', file: 'alpine.webp' },
] as const;
type Background = typeof backgroundOptions[number]['id'];

export function backgroundArtwork(id: Background) {
  const option = backgroundOptions.find(item => item.id === id);
  return option && 'file' in option ? `url("/environments/${option.file}")` : undefined;
}

export const mobileBackgroundGroups = [
  { ru: 'Природные детали', en: 'Natural details', ids: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'] },
  { ru: 'Мох и камни', en: 'Moss and stone', ids: ['11', '12', '13', '14', '15', '16'] },
] as const;
export type MobileBackground = typeof mobileBackgroundGroups[number]['ids'][number];

export function mobileBackgroundArtwork(id: MobileBackground | null) {
  return id ? `url("/environments/mobile/${id}.webp")` : undefined;
}

export type MargoAppearance = {
  palettes: Record<ColorMode, Palette | null>;
  background: Background;
  mobileBackground: MobileBackground | null;
  backgroundColors: Record<ColorMode, string | null>;
  intensity: number;
  bodyFont: FontChoice;
  headingFont: FontChoice;
};

const key = 'travelsplit-margo-appearance-v1';
const sidebarKey = 'travelsplit-margo-sidebar';
export const defaults: MargoAppearance = {
  palettes: { light: null, dark: null }, background: 'forest', mobileBackground: null,
  backgroundColors: { light: null, dark: null }, intensity: 100,
  bodyFont: 'default', headingFont: 'default',
};

export const presets = [
  { id: 'forest', ru: 'Живой лес', en: 'Living forest',
    light: { background: '#edf0e7', surface: '#f7f9f0', navigation: '#f9faf2', accent: '#dce99a', text: '#203628' },
    dark: { background: '#101e17', surface: '#172b20', navigation: '#203729', accent: '#dfeda1', text: '#f3f6e9' } },
  { id: 'coast', ru: 'Океан', en: 'Ocean',
    light: { background: '#e6eef2', surface: '#f5fafb', navigation: '#d8e7eb', accent: '#235d68', text: '#153340' },
    dark: { background: '#11232d', surface: '#1b3340', navigation: '#1d3844', accent: '#a6e1d8', text: '#e9f7f8' } },
  { id: 'sand', ru: 'Тёплый песок', en: 'Warm sand',
    light: { background: '#f4eee5', surface: '#fff9f0', navigation: '#efe1ce', accent: '#a14a36', text: '#382921' },
    dark: { background: '#251d18', surface: '#352923', navigation: '#432f28', accent: '#f2b59a', text: '#fff2e8' } },
] satisfies ({ id: string; ru: string; en: string } & Record<ColorMode, Palette>)[];

export const fonts = {
  default: null,
  system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
} satisfies Record<FontChoice, string | null>;

function validPalette(value: unknown): Palette | null {
  if (!value || typeof value !== 'object') return null;
  const colors = value as Partial<Palette>;
  if (!paletteFields.every(field => isHexColor(colors[field]))) return null;
  return { background: colors.background!, surface: colors.surface!, navigation: colors.navigation!,
    accent: colors.accent!, text: colors.text! };
}

export function loadMargoAppearance(): MargoAppearance {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    if (!value || typeof value !== 'object') return defaults;
    return {
      palettes: { light: validPalette(value.palettes?.light), dark: validPalette(value.palettes?.dark) },
      background: backgroundOptions.some(item => item.id === value.background) ? value.background : defaults.background,
      mobileBackground: mobileBackgroundGroups.some(group => group.ids.some(id => id === value.mobileBackground))
        ? value.mobileBackground : null,
      backgroundColors: {
        light: isHexColor(value.backgroundColors?.light) ? value.backgroundColors.light : null,
        dark: isHexColor(value.backgroundColors?.dark) ? value.backgroundColors.dark : null,
      },
      intensity: Number.isFinite(value.intensity) ? Math.max(0, Math.min(100, value.intensity)) : defaults.intensity,
      bodyFont: Object.hasOwn(fonts, value.bodyFont) ? value.bodyFont : defaults.bodyFont,
      headingFont: Object.hasOwn(fonts, value.headingFont) ? value.headingFont : defaults.headingFont,
    };
  } catch { return defaults; }
}

export function saveMargoAppearance(value: MargoAppearance) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

export function loadCompactSidebar() {
  try { return localStorage.getItem(sidebarKey) === 'compact'; }
  catch { return false; }
}

export function saveCompactSidebar(compact: boolean) {
  try { localStorage.setItem(sidebarKey, compact ? 'compact' : 'expanded'); }
  catch { /* The layout remains usable for the current session. */ }
}

export function legibleText(text: string, background: string) {
  return contrast(text, background) >= 4.5 ? text : readableOn(background);
}

function mutedText(ink: string, background: string) {
  const muted = mix(ink, background, 0.28);
  return contrast(muted, background) >= 4.5 ? muted : ink;
}

function colorTokens(colors: Palette) {
  const { background, surface, navigation, accent, text } = colors;
  const ink = legibleText(text, background);
  const surfaceInk = legibleText(text, surface);
  const navInk = legibleText(text, navigation);
  const muted = mutedText(ink, background);
  return {
    '--bg': background, '--ink': ink, '--muted': muted,
    '--surface': surface, '--panel': surface, '--panel2': mix(surface, surfaceInk, .09),
    '--surface-hover': mix(surface, surfaceInk, .07), '--input': mix(surface, surfaceInk, .06),
    '--glass': navigation, '--line': mix(background, ink, .27), '--glass-edge': mix(navigation, navInk, .3),
    '--accent': accent, '--accent-ink': readableOn(accent), '--emphasis': legibleText(accent, background),
    '--olive': legibleText(accent, surface), '--margo-surface-ink': surfaceInk,
    '--margo-surface-muted': mutedText(surfaceInk, surface),
    '--margo-nav-ink': navInk, '--margo-nav-muted': mutedText(navInk, navigation),
    '--margo-nav-line': mix(navigation, navInk, .27), '--margo-surface-line': mix(surface, surfaceInk, .27),
    '--map': mix(surface, accent, .09), '--land': mix(surface, accent, .34),
    '--water': mix(background, accent, .09),
    '--margo-scene-wash': `linear-gradient(180deg,${background}b0,${background} 92%)`,
  };
}

const colorProperties = Object.keys(colorTokens(presets[0].light));

export function applyMargoAppearance(root: HTMLElement, settings: MargoAppearance, mode: ColorMode) {
  const background = settings.backgroundColors?.[mode];
  const colors = settings.palettes[mode];
  const palette = background ? { ...(colors || presets[0][mode]), background } : colors;
  root.dataset.theme = mode;
  const artwork = backgroundArtwork(settings.background);
  root.dataset.margoBackdrop = artwork ? 'artwork' : settings.background;
  if (artwork) root.style.setProperty('--margo-artwork', artwork);
  else root.style.removeProperty('--margo-artwork');
  const mobileArtwork = mobileBackgroundArtwork(settings.mobileBackground);
  if (mobileArtwork) {
    root.dataset.margoMobileBackdrop = 'on';
    root.style.setProperty('--margo-mobile-artwork', mobileArtwork);
  } else {
    delete root.dataset.margoMobileBackdrop;
    root.style.removeProperty('--margo-mobile-artwork');
  }
  root.dataset.margoCustomPalette = palette ? 'on' : 'off';
  root.dataset.margoHeading = settings.headingFont === 'default' ? 'off' : 'on';
  for (const property of colorProperties) root.style.removeProperty(property);
  if (palette) {
    for (const [name, value] of Object.entries(colorTokens(palette))) root.style.setProperty(name, value);
  }
  root.style.setProperty('--margo-background-strength', String(settings.intensity / 100));
  for (const [property, font] of [['--margo-body-font', fonts[settings.bodyFont]], ['--margo-heading-font', fonts[settings.headingFont]]] as const) {
    if (font) root.style.setProperty(property, font);
    else root.style.removeProperty(property);
  }
}
