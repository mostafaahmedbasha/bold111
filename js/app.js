/* BOLD — bootstrap: load the data files, then wake every module in order. */
import { store } from './store.js';
import { initTheme } from './theme.js';
import { initI18n, t, pick, setLang, getLang } from './i18n.js';
import { initCart, waHref, closeCart } from './cart.js';
import { initSearch } from './search.js';
import { initBottomNav } from './bottom-nav.js';
import { initSplash } from './splash.js';
import { initAnimations } from './animations.js';
import { initProducts } from './products.js';
import { initTracking, track } from './tracking.js';
import { renderSocial, socialEntries } from './social-icons.js';

async function getJSON(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res.json();
}

export async function loadData() {
  const [settings, products, pages] = await Promise.all([
    getJSON('data/settings.json'),
    getJSON('data/products.json'),
    getJSON('data/pages.json')
  ]);
  store.set({
    settings,
    products: Array.isArray(products) ? products : (products.items || []),
    pages: Array.isArray(pages) ? pages : (pages.items || []),
    ready: true
  });
  return store.get();
}

/* ---------- header menu ---------- */
function initMenu() {
  const panel = document.getElementById('menuPanel');
  const btn = document.getElementById('menuBtn');
  const close = document.getElementById('menuClose');
  if (!panel || !btn) return;

  const open = () => {
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    btn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
    close?.focus({ preventScroll: true });
  };
  const shut = () => {
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
  };

  btn.addEventListener('click', open);
  close?.addEventListener('click', shut);
  panel.querySelectorAll('a').forEach((a) => a.addEventListener('click', shut));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('is-open')) shut();
  });
  document.addEventListener('click', (e) => {
    if (!panel.classList.contains('is-open')) return;
    if (panel.contains(e.target) || btn.contains(e.target)) return;
    shut();
  });
}

/* ---------- footer ---------- */
function initFooter() {
  const settings = store.get().settings || {};
  const pages = store.get().pages || [];
  const nav = document.getElementById('footerNav');
  if (nav) {
    nav.textContent = '';
    for (const page of pages) {
      const a = document.createElement('a');
      a.href = `page.html?slug=${encodeURIComponent(page.slug)}`;
      a.textContent = pick(page.title);
      nav.appendChild(a);
    }
  }

  const wa = waHref();
  const fab = document.getElementById('waFab');
  if (fab) fab.href = wa;
  const menuWa = document.getElementById('menuWa');
  if (menuWa) menuWa.href = wa;

  renderSocial(document.getElementById('footerSocial'), socialEntries(settings.social, wa));

  const year = document.getElementById('footerYear');
  if (year) year.textContent = `© ${new Date().getFullYear()}`;

  const note = document.querySelector('.footer__note');
  if (note && settings.showMadeIn !== false) {
    const span = document.createElement('span');
    span.style.display = 'block';
    span.style.marginTop = '4px';
    span.textContent = t('footer.madeIn');
    note.appendChild(span);
  }

  if (fab) {
    fab.addEventListener('click', () => {
      track('Contact', {});
    });
  }
}

/* ---------- language + theme buttons ---------- */
function initControls() {
  const langBtn = document.getElementById('langBtn');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      const next = getLang() === 'ar' ? 'en' : 'ar';
      setLang(next);
      // re-render everything that owns its own text
      initFooter();
    });
  }
}

export function initChrome() {
  initTheme();
  initI18n();
  initCart();
  initSearch();
  initBottomNav();
  initMenu();
  initFooter();
  initControls();
  initTracking(store.get().settings);
  const settings = store.get().settings || {};
  const ann = settings.announcement || {};
  initAnimations(ann.enabled === false ? [] : (ann.items || []).map(pick));

  store.subscribe((state, changed) => {
    if (changed.includes('lang')) initFooter();
  });
}

/* ---------- index page ---------- */
async function bootIndex() {
  initSplash();
  try {
    await loadData();
  } catch (err) {
    console.error(err);
    const grid = document.getElementById('productGrid');
    if (grid) {
      const note = document.createElement('div');
      note.className = 'empty';
      const strong = document.createElement('strong');
      strong.textContent = t('misc.error');
      note.appendChild(strong);
      grid.appendChild(note);
    }
    return;
  }
  initChrome();
  initProducts();
}

if (document.getElementById('productGrid')) bootIndex();

export { t, pick };
