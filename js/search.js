/* BOLD — quick search: debounced, Arabic-normalised, keyboard and screen-reader friendly. */
import { store } from './store.js';
import { t, pick, money, categoryName } from './i18n.js';
import { waHref } from './cart.js';

const MAX_RESULTS = 6;
let overlay, input, resultsBox, recentBox, recentWrap;
let activeIndex = -1;
let currentResults = [];
let timer = null;

/** Arabic search normalisation: unify alef/teh-marbuta/yeh, drop tashkeel and tatweel. */
export function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/\s+/g, ' ')
    .trim();
}

function searchProducts(query) {
  const q = normalize(query);
  if (!q) return [];
  const products = store.get().products || [];
  const scored = [];
  for (const product of products) {
    const name = normalize(pick(product.name));
    const desc = normalize(pick(product.desc));
    const cat = normalize(categoryName(product.category));
    const colors = normalize((product.colors || []).map((c) => pick(c.name)).join(' '));
    const sizes = normalize((product.sizes || []).join(' '));
    let score = 0;
    if (name === q) score += 100;
    if (name.startsWith(q)) score += 50;
    if (name.includes(q)) score += 30;
    if (cat.includes(q)) score += 18;
    if (colors.includes(q)) score += 14;
    if (sizes.split(' ').includes(q)) score += 10;
    if (desc.includes(q)) score += 6;
    if (score > 0) scored.push({ product, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.product);
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function addRecent(query) {
  const q = query.trim();
  if (!q) return;
  const list = store.get().recent.filter((x) => normalize(x) !== normalize(q));
  list.unshift(q);
  store.set({ recent: list.slice(0, 6) });
}

function renderRecent() {
  if (!recentBox) return;
  const recent = store.get().recent || [];
  recentBox.textContent = '';
  if (recentWrap) recentWrap.hidden = recent.length === 0;
  for (const query of recent) {
    const chip = el('button', 'chip', query);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      if (input) input.value = query;
      runSearch(query);
    });
    recentBox.appendChild(chip);
  }
}

function setActive(index) {
  const items = Array.from(resultsBox.querySelectorAll('[role="option"]'));
  if (!items.length) return;
  activeIndex = Math.max(0, Math.min(index, items.length - 1));
  items.forEach((item, i) => {
    item.setAttribute('aria-selected', String(i === activeIndex));
    if (i === activeIndex) item.scrollIntoView({ block: 'nearest' });
  });
  input?.setAttribute('aria-activedescendant', items[activeIndex].id);
}

function runSearch(query) {
  const q = (query || '').trim();
  if (!resultsBox) return;
  resultsBox.textContent = '';
  activeIndex = -1;
  input?.setAttribute('aria-expanded', q ? 'true' : 'false');

  if (!q) {
    currentResults = [];
    renderRecent();
    return;
  }

  const matches = searchProducts(q);
  currentResults = matches.slice(0, MAX_RESULTS);

  if (!matches.length) {
    const empty = el('p', 'muted small', t('search.noResults', { q }));
    empty.style.padding = '18px 4px';
    resultsBox.appendChild(empty);
    return;
  }

  const label = el('p', 'search__label', t('search.resultsLabel'));
  resultsBox.appendChild(label);

  currentResults.forEach((product, i) => {
    const colors = product.colors || [];
    const button = el('button', 'search-result');
    button.type = 'button';
    button.id = `search-opt-${i}`;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', 'false');
    button.tabIndex = -1;

    const img = el('img');
    img.src = (colors[0] && colors[0].images && colors[0].images[0]) || 'images/placeholder-hoodie.svg';
    img.alt = '';
    img.loading = 'lazy';

    const mid = el('span');
    mid.appendChild(el('span', 'search-result__name', pick(product.name)));
    mid.appendChild(el('span', 'search-result__meta', `${categoryName(product.category)} · ${colors.length} ${t('product.colors')}`));

    button.append(img, mid, el('span', 'search-result__price', money(product.price)));
    button.addEventListener('click', () => {
      addRecent(q);
      location.href = `product.html?id=${encodeURIComponent(product.id)}`;
    });
    resultsBox.appendChild(button);
  });

  if (matches.length > MAX_RESULTS) {
    const all = el('a', 'btn btn--ghost search__all', t('search.viewAll', { n: matches.length }));
    all.href = `index.html?q=${encodeURIComponent(q)}`;
    all.addEventListener('click', () => addRecent(q));
    resultsBox.appendChild(all);
  }
}

export function openSearch(initialQuery) {
  if (!overlay) return;
  overlay.classList.add('is-open');
  document.body.classList.add('is-locked');
  document.getElementById('waFab')?.classList.add('is-hidden');
  if (initialQuery && input) input.value = initialQuery;
  renderRecent();
  runSearch(input ? input.value : '');
  setTimeout(() => input?.focus({ preventScroll: true }), 40);
}

export function closeSearch() {
  if (!overlay) return;
  overlay.classList.remove('is-open');
  document.body.classList.remove('is-locked');
  document.getElementById('waFab')?.classList.remove('is-hidden');
  input?.setAttribute('aria-expanded', 'false');
}

export function initSearch() {
  overlay = document.getElementById('searchOverlay');
  input = document.getElementById('searchInput');
  resultsBox = document.getElementById('searchResults');
  recentBox = document.getElementById('searchRecent');
  recentWrap = document.getElementById('searchRecentWrap');
  if (!overlay || !input) return;

  document.getElementById('searchBtn')?.addEventListener('click', () => openSearch());
  document.getElementById('navSearch')?.addEventListener('click', () => openSearch());
  document.getElementById('searchClose')?.addEventListener('click', closeSearch);

  const wa = document.getElementById('searchWaBtn');
  if (wa) wa.href = waHref();

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => runSearch(input.value), 150);
  });

  input.addEventListener('keydown', (e) => {
    const items = Array.from(resultsBox.querySelectorAll('[role="option"]'));
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(activeIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(activeIndex <= 0 ? items.length - 1 : activeIndex - 1);
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0 && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].click();
      } else if (input.value.trim()) {
        addRecent(input.value);
        location.href = `index.html?q=${encodeURIComponent(input.value.trim())}`;
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch();
    }
  });

  // focus trap inside the overlay
  overlay.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusables = overlay.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('is-open')) closeSearch();
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      openSearch();
    }
  });

  store.subscribe((state, changed) => {
    if (changed.includes('recent')) renderRecent();
    if (changed.includes('lang') && overlay.classList.contains('is-open')) runSearch(input.value);
  });

  // a ?q= from "view all" lands as an applied filter on the grid
  const params = new URLSearchParams(location.search);
  const q = params.get('q');
  if (q && document.getElementById('productGrid')) {
    store.setFilters({ q: q.trim(), category: 'all', view: 'all' });
    addRecent(q);
  }
}
