import interfaceHtml from '../travelsplit/dist/index.html?raw';
import { loadCompactSidebar } from './margoAppearance';
import type { ChromeSlots } from './MargoChrome';
import { requireAccount } from './AuthEntry';
import type { User } from './auth';

const journalPath = /^(?:\/journal(?:\/|$)|\/trips\/|\/(?:atlas|albums)\/?$)/;

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(src, location.origin).href;
    script.onload = () => resolve();
    script.onerror = () => reject(Error(`Не удалось загрузить ${src}`));
    document.body.append(script);
  });
}

function createChrome(): ChromeSlots {
  const brand = document.querySelector<HTMLElement>('.header .brand')!;
  const top = document.createElement('div');
  top.className = 'margo-header-top';
  brand.before(top);
  const toggle = document.createElement('div');
  toggle.className = 'margo-toggle-slot';
  top.append(brand, toggle);

  const appearance = document.createElement('div');
  appearance.id = 'margo-appearance-slot';
  document.getElementById('desktop-nav')!.after(appearance);

  const drawer = document.createElement('dialog');
  drawer.id = 'margo-mobile-drawer';
  drawer.setAttribute('aria-labelledby', 'margo-drawer-title');
  const content = document.createElement('div');
  content.className = 'margo-drawer-content';
  const drawerHeading = document.createElement('div');
  drawerHeading.className = 'margo-drawer-heading';
  content.append(drawerHeading, document.getElementById('mobile-nav')!);
  drawer.append(content);
  document.body.append(drawer);
  return { toggle, appearance, drawer, drawerHeading };
}

async function openMargo(account: User) {
  const template = new DOMParser().parseFromString(interfaceHtml, 'text/html');
  document.documentElement.dataset.theme = template.documentElement.dataset.theme;
  const scripts = [...template.querySelectorAll('script[src]')].map(script => script.getAttribute('src')!);
  template.querySelectorAll('script').forEach(script => script.remove());
  for (const original of template.head.querySelectorAll<HTMLLinkElement>('link[href]')) {
    const link = document.importNode(original, true);
    link.href = new URL(original.getAttribute('href')!, location.origin).href;
    document.head.append(link);
  }
  document.body.replaceChildren(...Array.from(template.body.children, node => document.importNode(node, true)));
  document.documentElement.dataset.margoSidebar = loadCompactSidebar() ? 'compact' : 'expanded';
  const chrome = createChrome();

  const controls = document.createElement('div');
  controls.id = 'margo-account-controls';
  document.getElementById('profile')!.before(controls);
  const integration = document.createElement('div');
  integration.id = 'margo-integration';
  document.body.append(integration);

  window.travelSplitSkipServiceWorker = import.meta.env.DEV;
  const { mountMargo } = await import('./MargoIntegration');
  for (const src of scripts) {
    if (src === 'app.js') await loadScript('/integration.js');
    await loadScript(src);
  }
  mountMargo(integration, controls, chrome, account);
}

async function start() {
  const root = document.getElementById('root')!;
  const account = await requireAccount(root);
  if (journalPath.test(location.pathname)) {
    (await import('./main')).mountJournal(root, account);
  } else {
    await openMargo(account);
  }
}

start().catch(error => {
  console.error(error);
  const content = document.getElementById('main') || document.getElementById('root');
  if (content) content.textContent = 'Не удалось загрузить TravelSplit. Обновите страницу.';
});
