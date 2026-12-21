/* BOLD — dark by default, remembered in the store (localStorage). */
import { store } from './store.js';

const META = { dark: '#0a0a0b', light: '#f7f7f8' };

export function currentTheme() {
  return store.get().theme === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', META[next]);

  const btn = document.getElementById('themeBtn');
  if (btn) {
    const use = btn.querySelector('use');
    if (use) use.setAttribute('href', next === 'dark' ? '#i-sun' : '#i-moon');
    btn.setAttribute('aria-label', next === 'dark' ? 'الوضع الفاتح' : 'الوضع الغامق');
    btn.setAttribute('aria-pressed', String(next === 'light'));
  }
}

export function setTheme(theme) {
  store.set({ theme: theme === 'light' ? 'light' : 'dark' });
  applyTheme(theme);
}

export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  const btn = document.getElementById('themeBtn');
  if (btn) {
    btn.classList.remove('is-rotating');
    void btn.offsetWidth;
    btn.classList.add('is-rotating');
    setTimeout(() => btn.classList.remove('is-rotating'), 520);
  }
}

export function initTheme() {
  applyTheme(currentTheme());

  const btn = document.getElementById('themeBtn');
  if (btn) btn.addEventListener('click', toggleTheme);

  store.subscribe((state, changed) => {
    if (changed.includes('theme')) applyTheme(state.theme);
  });

  // follow the OS only until the visitor makes a choice of their own
  const mq = window.matchMedia('(prefers-color-scheme: light)');
  if (mq.addEventListener) {
    mq.addEventListener('change', (e) => {
      if (!store.get().theme) setTheme(e.matches ? 'light' : 'dark');
    });
  }
}
