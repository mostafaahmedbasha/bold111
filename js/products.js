/* BOLD — catalogue: category rail, filters, sort, cards, quick add. */
import { store, toggleWishlist, inWishlist } from './store.js';
import { t, pick, money, categoryName } from './i18n.js';
import { quickAdd, toast, openCart } from './cart.js';

const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

export function productsAll() { return store.get().products || []; }

export function productById(id) { return productsAll().find((p) => p.id === id) || null; }

export function colorOf(product, colorId) {
  if (!product) return null;
  return (product.colors || []).find((c) => c.id === colorId) || (product.colors || [])[0] || null;
}

export function imagesOf(product, colorId) {
  const color = colorOf(product, colorId);
  const images = (color && color.images) || [];
  return images.length ? images : ['images/placeholder-hoodie.svg'];
}

function priceOf(product) { return Number(product.price) || 0; }

function isSoldOut(product) {
  if (product.soldOut) return true;
  const sizes = product.sizes || [];
  const out = product.soldOutSizes || [];
  return sizes.length > 0 && sizes.every((s) => out.includes(s));
}

function isNew(product) {
  if (product.new) return true;
  if (!product.created) return false;
  const age = Date.now() - new Date(product.created).getTime();
  return age >= 0 && age < 1000 * 60 * 60 * 24 * 30;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

/* ---------- filtering ---------- */
export function visibleProducts() {
  const { filters, wishlist } = store.get();
  let list = productsAll().slice();

  if (filters.view === 'wishlist') list = list.filter((p) => wishlist.includes(p.id));
  if (filters.category && filters.category !== 'all') {
    if (filters.category === 'new') list = list.filter(isNew);
    else list = list.filter((p) => p.category === filters.category);
  }
  if (filters.size && filters.size !== 'all') {
    list = list.filter((p) => (p.sizes || []).includes(filters.size) && !(p.soldOutSizes || []).includes(filters.size));
  }
  if (filters.avail === 'in') list = list.filter((p) => !isSoldOut(p));
  if (filters.avail === 'out') list = list.filter(isSoldOut);
  if (filters.q) {
    const q = filters.q.toLowerCase();
    list = list.filter((p) => `${pick(p.name)} ${pick(p.desc)} ${categoryName(p.category)}`.toLowerCase().includes(q));
  }

  const sort = filters.sort;
  if (sort === 'price-asc') list.sort((a, b) => priceOf(a) - priceOf(b));
  else if (sort === 'price-desc') list.sort((a, b) => priceOf(b) - priceOf(a));
  else if (sort === 'new') list.sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
  else list.sort((a, b) => (Number(b.featured) || 0) - (Number(a.featured) || 0) || String(b.created || '').localeCompare(String(a.created || '')));

  return list;
}

/* ---------- categories rail ---------- */
function renderCategories() {
  const row = document.getElementById('catRow');
  if (!row) return;
  const settings = store.get().settings || {};
  const cats = settings.categories || [];
  const active = store.get().filters.category;
  row.textContent = '';

  for (const cat of cats) {
    const count = productsAll().filter((p) => p.category === cat.id).length;
    const card = el('a', `cat${active === cat.id ? ' is-active' : ''}`);
    card.href = `#products`;
    card.setAttribute('role', 'listitem');
    card.dataset.category = cat.id;
    card.setAttribute('aria-label', `${pick(cat.name)} — ${t('filter.count', { n: count })}`);

    const media = el('div', 'cat__media');
    const img = el('img');
    img.src = cat.image || 'images/categories/oversized.svg';
    img.alt = pick(cat.name);
    img.loading = 'lazy';
    img.width = 352; img.height = 440;
    img.addEventListener('error', () => { img.src = 'images/placeholder-hoodie.svg'; });
    media.appendChild(img);

    const label = el('span', 'cat__label');
    label.appendChild(el('span', null, pick(cat.name)));
    label.appendChild(el('span', 'cat__count', String(count)));
    card.append(media, label);

    card.addEventListener('click', (e) => {
      e.preventDefault();
      const next = store.get().filters.category === cat.id ? 'all' : cat.id;
      store.setFilters({ category: next, view: 'all' });
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    row.appendChild(card);
  }
}

/* ---------- chips ---------- */
function renderChips() {
  const box = document.getElementById('catChips');
  if (!box) return;
  const settings = store.get().settings || {};
  const cats = settings.categories || [];
  const { filters } = store.get();
  box.textContent = '';

  const make = (id, label) => {
    const b = el('button', 'chip', label);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(filters.category === id && filters.view !== 'wishlist'));
    b.addEventListener('click', () => {
      store.setFilters({ category: id, view: 'all' });
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    box.appendChild(b);
  };

  make('all', t('filter.all'));
  for (const cat of cats) make(cat.id, pick(cat.name));
  make('new', t('filter.new'));
}

function renderSizeFilter() {
  const sel = document.getElementById('sizeFilter');
  if (!sel) return;
  const current = store.get().filters.size;
  sel.textContent = '';
  const all = el('option', null, t('filter.allSizes'));
  all.value = 'all';
  sel.appendChild(all);
  for (const size of SIZES) {
    const o = el('option', null, size);
    o.value = size;
    sel.appendChild(o);
  }
  sel.value = current;
}

/* ---------- cards ---------- */
function buildCard(product) {
  const card = el('article', 'card reveal');
  card.dataset.id = product.id;
  const soldOut = isSoldOut(product);
  const colors = product.colors || [];
  const state = { color: (colors[0] && colors[0].id) || '', size: '' };

  const media = el('a', 'card__media');
  media.href = `product.html?id=${encodeURIComponent(product.id)}`;
  media.setAttribute('aria-label', pick(product.name));

  const main = el('img', 'card__img card__img--main');
  main.src = imagesOf(product, state.color)[0];
  main.alt = pick(product.name);
  main.loading = 'lazy';
  main.width = 600; main.height = 750;
  const alt = el('img', 'card__img card__img--alt');
  alt.src = imagesOf(product, state.color)[1] || imagesOf(product, state.color)[0];
  alt.alt = '';
  alt.loading = 'lazy';
  alt.width = 600; alt.height = 750;
  media.append(main, alt);

  if (soldOut) {
    const badge = el('span', 'card__badge card__badge--out', t('card.soldOut'));
    media.appendChild(badge);
  } else if (isNew(product)) {
    media.appendChild(el('span', 'card__badge', t('card.new')));
  }

  const wish = el('button', 'card__wish');
  wish.type = 'button';
  wish.setAttribute('aria-pressed', String(inWishlist(product.id)));
  wish.setAttribute('aria-label', `${t('a11y.wishlist')} — ${pick(product.name)}`);
  wish.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><use href="#i-heart"/></svg>';
  wish.addEventListener('click', (e) => {
    e.preventDefault();
    const added = toggleWishlist(product.id);
    wish.setAttribute('aria-pressed', String(added));
    wish.classList.remove('is-pop');
    void wish.offsetWidth;
    wish.classList.add('is-pop');
  });
  media.appendChild(wish);

  const body = el('div', 'card__body');
  const title = el('a', 'card__title', pick(product.name));
  title.href = media.href;

  const meta = el('div', 'card__meta');
  meta.appendChild(el('span', 'card__price', money(priceOf(product))));
  if (product.compareAt && Number(product.compareAt) > priceOf(product)) {
    meta.appendChild(el('span', 'card__compare', money(product.compareAt)));
  }

  const swatches = el('div', 'card__swatches');
  colors.forEach((color) => {
    const sw = el('button', 'swatch');
    sw.type = 'button';
    sw.style.background = color.hex;
    sw.setAttribute('aria-pressed', String(color.id === state.color));
    sw.setAttribute('aria-label', pick(color.name));
    sw.title = pick(color.name);
    sw.addEventListener('click', () => {
      state.color = color.id;
      state.size = '';
      swatches.querySelectorAll('.swatch').forEach((s) => s.setAttribute('aria-pressed', String(s === sw)));
      const imgs = imagesOf(product, color.id);
      main.src = imgs[0];
      alt.src = imgs[1] || imgs[0];
      body.querySelectorAll('.size-btn').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    });
    swatches.appendChild(sw);
  });

  const sizes = el('div', 'card__sizes');
  (product.sizes || []).forEach((size) => {
    const b = el('button', 'size-btn', size);
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    const out = (product.soldOutSizes || []).includes(size);
    if (out || soldOut) {
      b.disabled = true;
      b.title = t('card.someOut');
    }
    b.addEventListener('click', () => {
      state.size = size;
      sizes.querySelectorAll('.size-btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
    sizes.appendChild(b);
  });

  const quick = el('button', 'card__quick');
  quick.type = 'button';
  if (soldOut) {
    quick.disabled = true;
    quick.textContent = t('card.soldOut');
  } else {
    quick.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><use href="#i-plus"/></svg>';
    quick.appendChild(el('span', null, t('card.add')));
    quick.addEventListener('click', () => {
      if (!state.size) { openQuickSheet(product, state, main); return; }
      quickAdd(product.id, state.color, state.size, main);
    });
  }

  body.append(title, meta, swatches, sizes, quick);
  if (soldOut) body.appendChild(el('p', 'card__out-note', t('card.outNote')));

  card.append(media, body);
  return card;
}

function renderGrid() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  const list = visibleProducts();
  const { filters } = store.get();
  grid.textContent = '';

  if (!list.length) {
    const empty = el('div', 'empty');
    empty.appendChild(el('strong', null, filters.view === 'wishlist' ? t('wishlist.empty') : t('filter.count', { n: 0 })));
    empty.appendChild(el('span', null, filters.view === 'wishlist' ? t('wishlist.note') : t('search.waHelp')));
    grid.appendChild(empty);
  } else {
    for (const product of list) grid.appendChild(buildCard(product));
  }

  const count = document.getElementById('resultsCount');
  if (count) count.textContent = list.length === 1 ? t('filter.countOne') : t('filter.count', { n: list.length });

  const title = document.getElementById('productsTitle');
  if (title) title.textContent = filters.view === 'wishlist' ? t('home.wishlist') : t('home.products');

  observeReveals(grid);
}

/* ---------- quick add sheet ---------- */
let sheetState = null;

export function openQuickSheet(product, state, sourceImg) {
  const sheet = document.getElementById('quickSheet');
  const titleEl = document.getElementById('sheetTitle');
  const bodyEl = document.getElementById('sheetBody');
  if (!sheet || !titleEl || !bodyEl) return;
  sheetState = { product, color: state.color, size: state.size, sourceImg };

  titleEl.textContent = pick(product.name);
  bodyEl.textContent = '';

  const colorBlock = el('div');
  colorBlock.appendChild(el('span', 'option-label', t('product.color')));
  const colors = el('div', 'color-pick');
  (product.colors || []).forEach((color) => {
    const sw = el('button', 'swatch swatch--lg');
    sw.type = 'button';
    sw.style.background = color.hex;
    sw.setAttribute('aria-pressed', String(color.id === sheetState.color));
    sw.setAttribute('aria-label', pick(color.name));
    sw.addEventListener('click', () => {
      sheetState.color = color.id;
      colors.querySelectorAll('.swatch').forEach((x) => x.setAttribute('aria-pressed', String(x === sw)));
    });
    colors.appendChild(sw);
  });
  colorBlock.appendChild(colors);

  const sizeBlock = el('div');
  sizeBlock.appendChild(el('span', 'option-label', t('product.size')));
  const sizes = el('div', 'color-pick');
  (product.sizes || []).forEach((size) => {
    const b = el('button', 'chip', size);
    b.type = 'button';
    b.style.minWidth = '56px';
    b.style.height = '46px';
    b.style.justifyContent = 'center';
    const out = (product.soldOutSizes || []).includes(size);
    b.setAttribute('aria-pressed', String(size === sheetState.size));
    if (out) { b.disabled = true; b.style.opacity = '.4'; b.style.textDecoration = 'line-through'; }
    b.addEventListener('click', () => {
      sheetState.size = size;
      sizes.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
    sizes.appendChild(b);
  });
  sizeBlock.appendChild(sizes);

  const add = el('button', 'btn btn--block', t('product.add'));
  add.type = 'button';
  add.style.minHeight = '50px';
  add.addEventListener('click', () => {
    if (!sheetState.size) { toast(t('product.pickSizeFirst')); return; }
    quickAdd(product.id, sheetState.color, sheetState.size, sheetState.sourceImg);
    closeSheet();
    openCart();
  });

  bodyEl.append(colorBlock, sizeBlock, add);
  sheet.classList.add('is-open');
  sheet.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-locked');
}

export function closeSheet() {
  const sheet = document.getElementById('quickSheet');
  if (!sheet) return;
  sheet.classList.remove('is-open');
  sheet.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('is-locked');
}

/* ---------- reveal on scroll ---------- */
let observer = null;
export function observeReveals(root) {
  if (!('IntersectionObserver' in window)) {
    (root || document).querySelectorAll('.reveal').forEach((n) => n.classList.add('is-in'));
    return;
  }
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (!entry.isIntersecting) return;
        const node = entry.target;
        node.style.animationDelay = `${Math.min(i * 60, 300)}ms`;
        node.classList.add('is-in');
        observer.unobserve(node);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  }
  (root || document).querySelectorAll('.reveal:not(.is-in)').forEach((n) => observer.observe(n));
}


/* ---------- mobile sort & filter sheet ---------- */
export function activeFilterCount() {
  const f = store.get().filters;
  let n = 0;
  if (f.size !== 'all') n += 1;
  if (f.avail !== 'all') n += 1;
  if (f.sort !== 'featured') n += 1;
  return n;
}

function updateFilterCount() {
  const badge = document.getElementById('filterCount');
  if (!badge) return;
  const n = activeFilterCount();
  badge.textContent = String(n);
  badge.hidden = n === 0;
}

function filterGroup(title, options, current, pick, wide) {
  const wrap = el('div', `filter-group${wide ? ' filter-group--wide' : ''}`);
  wrap.appendChild(el('span', 'option-label', title));
  const row = el('div', 'filter-group__chips');
  options.forEach((option) => {
    const chip = el('button', `chip${option.span ? ' chip--span' : ''}`, option.label);
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(option.value === current));
    chip.addEventListener('click', () => {
      pick(option.value);
      renderFilterSheet();
      updateFilterCount();
    });
    row.appendChild(chip);
  });
  wrap.appendChild(row);
  return wrap;
}

export function renderFilterSheet() {
  const body = document.getElementById('filterBody');
  if (!body) return;
  const f = store.get().filters;
  body.textContent = '';

  body.appendChild(filterGroup(t('filter.size'), [
    { value: 'all', label: t('filter.allSizes'), span: true },
    ...SIZES.map((size) => ({ value: size, label: size }))
  ], f.size, (value) => store.setFilters({ size: value })));

  body.appendChild(filterGroup(t('filter.avail'), [
    { value: 'all', label: t('filter.availAll') },
    { value: 'in', label: t('filter.availIn') },
    { value: 'out', label: t('filter.availOut') }
  ], f.avail, (value) => store.setFilters({ avail: value })));

  body.appendChild(filterGroup(t('filter.sort'), [
    { value: 'featured', label: t('sort.featured') },
    { value: 'new', label: t('sort.new') },
    { value: 'price-asc', label: t('sort.priceAsc') },
    { value: 'price-desc', label: t('sort.priceDesc') }
  ], f.sort, (value) => store.setFilters({ sort: value }), true));
}

export function openFilterSheet() {
  const sheet = document.getElementById('filterSheet');
  const btn = document.getElementById('filterOpenBtn');
  if (!sheet) return;
  renderFilterSheet();
  sheet.classList.add('is-open');
  sheet.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-locked');
  document.getElementById('waFab')?.classList.add('is-hidden');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  sheet.querySelector('.sheet__panel')?.focus({ preventScroll: true });
}

export function closeFilterSheet() {
  const sheet = document.getElementById('filterSheet');
  const btn = document.getElementById('filterOpenBtn');
  if (!sheet) return;
  sheet.classList.remove('is-open');
  sheet.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('is-locked');
  document.getElementById('waFab')?.classList.remove('is-hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

/* ---------- init ---------- */
export function initProducts() {
  renderCategories();
  renderChips();
  renderSizeFilter();
  renderGrid();

  const sizeSel = document.getElementById('sizeFilter');
  if (sizeSel) sizeSel.addEventListener('change', () => store.setFilters({ size: sizeSel.value }));
  const availSel = document.getElementById('availFilter');
  if (availSel) availSel.addEventListener('change', () => store.setFilters({ avail: availSel.value }));
  const sortSel = document.getElementById('sortSelect');
  if (sortSel) sortSel.addEventListener('change', () => store.setFilters({ sort: sortSel.value }));

  document.querySelectorAll('[data-close-sheet]').forEach((b) => b.addEventListener('click', closeSheet));

  const filterBtn = document.getElementById('filterOpenBtn');
  if (filterBtn) filterBtn.addEventListener('click', openFilterSheet);
  document.querySelectorAll('[data-close-filter]').forEach((b) => b.addEventListener('click', closeFilterSheet));
  const applyBtn = document.getElementById('filterApply');
  if (applyBtn) applyBtn.addEventListener('click', closeFilterSheet);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('filterSheet')?.classList.contains('is-open')) closeFilterSheet();
  });
  updateFilterCount();

  const view = new URLSearchParams(location.search).get('view');
  if (view === 'wishlist') store.setFilters({ view: 'wishlist', category: 'all' });

  store.subscribe((state, changed) => {
    if (changed.includes('filters') || changed.includes('wishlist') || changed.includes('products') || changed.includes('lang') || changed.includes('settings')) {
      renderCategories();
      renderChips();
      renderSizeFilter();
      renderGrid();
      if (availSel) availSel.value = state.filters.avail;
      if (sortSel) sortSel.value = state.filters.sort;
      updateFilterCount();
      if (document.getElementById('filterSheet')?.classList.contains('is-open')) renderFilterSheet();
    }
  });
}
