/* BOLD — one reactive store for cart, wishlist, language, theme and filters.
   Every module reads from here and subscribes; nothing keeps its own copy. */

const KEY = 'bold.store.v1';
const PERSIST = ['cart', 'wishlist', 'lang', 'theme', 'recent'];

const initial = {
  cart: [],        // [{id, color, size, qty}]
  wishlist: [],    // [id]
  lang: null,      // 'ar' | 'en'
  theme: null,     // 'dark' | 'light'
  recent: [],      // recent search strings
  filters: { category: 'all', size: 'all', avail: 'all', sort: 'featured', q: '', view: 'all' },
  products: [],
  settings: null,
  pages: [],
  ready: false
};

function readSaved() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const out = {};
    for (const k of PERSIST) {
      if (parsed && Object.prototype.hasOwnProperty.call(parsed, k)) out[k] = parsed[k];
    }
    return out;
  } catch (err) {
    return {};
  }
}

function save() {
  try {
    const out = {};
    for (const k of PERSIST) out[k] = state[k];
    localStorage.setItem(KEY, JSON.stringify(out));
  } catch (err) {
    /* storage disabled (private mode) — the store still works for this session */
  }
}

let state = Object.assign({}, initial, readSaved());

const listeners = new Set();
const bus = new Map();

function notify(changed) {
  for (const fn of Array.from(listeners)) {
    try { fn(state, changed); } catch (err) { console.error(err); }
  }
}

export const store = {
  get() { return state; },

  /** Merge a patch into state, persist what should persist, notify. */
  set(patch) {
    const changed = Object.keys(patch);
    state = Object.assign({}, state, patch);
    if (changed.some((k) => PERSIST.includes(k))) save();
    notify(changed);
  },

  /** Merge a patch into state.filters. */
  setFilters(patch) {
    state = Object.assign({}, state, { filters: Object.assign({}, state.filters, patch) });
    notify(['filters']);
  },

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  on(event, fn) {
    if (!bus.has(event)) bus.set(event, new Set());
    bus.get(event).add(fn);
    return () => bus.get(event).delete(fn);
  },

  emit(event, detail) {
    const set = bus.get(event);
    if (!set) return;
    for (const fn of Array.from(set)) {
      try { fn(detail); } catch (err) { console.error(err); }
    }
  }
};

/* ---------- cart helpers (pure functions over the store) ---------- */
export function lineKey(line) { return `${line.id}__${line.color}__${line.size}`; }

export function addToCart(id, color, size, qty = 1) {
  const cart = state.cart.slice();
  const key = `${id}__${color}__${size}`;
  const found = cart.find((l) => lineKey(l) === key);
  if (found) found.qty = Math.min(99, found.qty + qty);
  else cart.push({ id, color, size, qty });
  store.set({ cart });
  store.emit('cart:add', { id, color, size, qty });
  return true;
}

export function setQty(key, qty) {
  const cart = state.cart
    .map((l) => (lineKey(l) === key ? Object.assign({}, l, { qty }) : l))
    .filter((l) => l.qty > 0);
  store.set({ cart });
}

export function removeLine(key) {
  store.set({ cart: state.cart.filter((l) => lineKey(l) !== key) });
}

export function clearCart() { store.set({ cart: [] }); }

export function cartCount() {
  return state.cart.reduce((n, l) => n + l.qty, 0);
}

export function toggleWishlist(id) {
  const has = state.wishlist.includes(id);
  store.set({ wishlist: has ? state.wishlist.filter((x) => x !== id) : state.wishlist.concat(id) });
  store.emit('wishlist:toggle', { id, added: !has });
  return !has;
}

export function inWishlist(id) { return state.wishlist.includes(id); }
