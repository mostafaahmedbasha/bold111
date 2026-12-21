/* BOLD — cart: drawer, badges, totals and the WhatsApp order message. */
import { store, addToCart, setQty, removeLine, lineKey, cartCount, toggleWishlist, inWishlist } from './store.js';
import { t, pick, money, getLang } from './i18n.js';
import { track } from './tracking.js';

export { addToCart, setQty, removeLine, cartCount, toggleWishlist, inWishlist } from './store.js';

/* ---------- phone + links ---------- */
export function normalizePhone(raw) {
  let digits = String(raw || '').replace(/[^\d+]/g, '').replace(/\+/g, '');
  digits = digits.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = '20' + digits.slice(1);
  if (digits.length === 10 && digits.startsWith('1')) digits = '20' + digits;
  if (!digits.startsWith('20') && digits.length === 12 && digits.startsWith('200')) digits = '20' + digits.slice(3);
  return digits;
}

export function waHref(text) {
  const settings = store.get().settings || {};
  const number = normalizePhone((settings.whatsapp && settings.whatsapp.number) || '');
  const body = text != null ? text : pick(settings.whatsapp && settings.whatsapp.message) || '';
  const query = body ? `?text=${encodeURIComponent(body)}` : '';
  return number ? `https://wa.me/${number}${query}` : '#';
}

/* ---------- products lookup ---------- */
function findProduct(id) {
  return (store.get().products || []).find((p) => p.id === id) || null;
}

function colorOf(product, colorId) {
  if (!product) return null;
  return (product.colors || []).find((c) => c.id === colorId) || (product.colors || [])[0] || null;
}

function imageOf(product, colorId, index = 0) {
  const color = colorOf(product, colorId);
  const images = (color && color.images) || [];
  return images[index] || images[0] || 'images/placeholder-hoodie.svg';
}

function priceOf(product) {
  return product ? Number(product.price) || 0 : 0;
}

/* ---------- totals ---------- */
export function totals() {
  const settings = store.get().settings || {};
  const ship = settings.shipping || {};
  const cart = store.get().cart;
  let subtotal = 0;
  for (const line of cart) subtotal += priceOf(findProduct(line.id)) * line.qty;
  const threshold = Number(ship.freeThreshold) || 0;
  const fee = Number(ship.fee) || 0;
  const free = threshold > 0 && subtotal >= threshold;
  const shipping = cart.length === 0 ? 0 : free ? 0 : fee;
  return { subtotal, shipping, total: subtotal + shipping, free, fee, threshold, count: cartCount() };
}

/* ---------- badges ---------- */
export function renderBadges() {
  const cart = cartCount();
  const wish = store.get().wishlist.length;
  document.querySelectorAll('[data-badge="cart"]').forEach((el) => {
    el.textContent = String(cart);
    el.classList.toggle('is-on', cart > 0);
    el.setAttribute('aria-hidden', cart > 0 ? 'false' : 'true');
  });
  document.querySelectorAll('[data-badge="wishlist"]').forEach((el) => {
    el.textContent = String(wish);
    el.classList.toggle('is-on', wish > 0);
    el.setAttribute('aria-hidden', wish > 0 ? 'false' : 'true');
  });
}

export function bumpBadge(kind = 'cart') {
  document.querySelectorAll(`[data-badge="${kind}"]`).forEach((el) => {
    el.classList.remove('is-bump');
    void el.offsetWidth;
    el.classList.add('is-bump');
  });
}

/* ---------- drawer ---------- */
let drawer, body, foot, fab;

export function openCart() {
  if (!drawer) return;
  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-locked');
  if (fab) fab.classList.add('is-hidden');
  const btn = document.getElementById('cartBtn');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  const panel = drawer.querySelector('.drawer__panel');
  if (panel) panel.focus({ preventScroll: true });
}

export function closeCart() {
  if (!drawer) return;
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('is-locked');
  if (fab) fab.classList.remove('is-hidden');
  const btn = document.getElementById('cartBtn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function renderCart() {
  if (!body) return;
  const cart = store.get().cart;
  body.textContent = '';

  if (!cart.length) {
    const wrap = el('div', 'cart-empty');
    wrap.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>';
    wrap.appendChild(el('p', null, t('cart.empty')));
    const cta = el('button', 'btn btn--ghost', t('cart.emptyCta'));
    cta.type = 'button';
    cta.style.marginTop = '14px';
    cta.addEventListener('click', () => {
      closeCart();
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    wrap.appendChild(cta);
    body.appendChild(wrap);
    foot.hidden = true;
    return;
  }

  for (const line of cart) {
    const product = findProduct(line.id);
    const name = product ? pick(product.name) : line.id;
    const color = product ? colorOf(product, line.color) : null;
    const row = el('div', 'cart-line');
    const img = el('img', 'cart-line__img');
    img.src = imageOf(product, line.color);
    img.alt = name;
    img.loading = 'lazy';
    img.width = 66; img.height = 82;

    const mid = el('div');
    mid.appendChild(el('p', 'cart-line__name', name));
    mid.appendChild(el('p', 'cart-line__opts', `${color ? pick(color.name) : line.color} · ${line.size}`));
    const qty = el('div', 'qty');
    const minus = el('button', null, '−');
    minus.type = 'button';
    minus.setAttribute('aria-label', '−');
    const count = el('span', null, String(line.qty));
    const plus = el('button', null, '+');
    plus.type = 'button';
    plus.setAttribute('aria-label', '+');
    minus.addEventListener('click', () => setQty(lineKey(line), line.qty - 1));
    plus.addEventListener('click', () => setQty(lineKey(line), Math.min(99, line.qty + 1)));
    qty.append(minus, count, plus);
    mid.appendChild(qty);

    const end = el('div', 'cart-line__end');
    end.appendChild(el('span', 'cart-line__price', money(priceOf(product) * line.qty)));
    const rm = el('button', 'cart-line__remove', t('cart.remove'));
    rm.type = 'button';
    rm.setAttribute('aria-label', `${t('a11y.remove')} — ${name}`);
    rm.addEventListener('click', () => removeLine(lineKey(line)));
    end.appendChild(rm);

    row.append(img, mid, end);
    body.appendChild(row);
  }

  const sum = totals();
  foot.hidden = false;
  foot.textContent = '';

  const summary = el('div', 'cart-summary');
  const row1 = el('div', 'cart-summary__row');
  row1.append(el('span', null, t('cart.subtotal')), el('span', null, money(sum.subtotal)));
  const row2 = el('div', 'cart-summary__row');
  row2.append(el('span', null, t('cart.shipping')),
    el('span', null, sum.shipping === 0 ? t('cart.free') : money(sum.shipping)));
  const row3 = el('div', 'cart-summary__row cart-summary__row--total');
  row3.append(el('span', null, t('cart.total')), el('span', null, money(sum.total)));
  summary.append(row1, row2, row3);
  foot.appendChild(summary);

  const note = el('p', 'cart-note');
  note.textContent = sum.free || !sum.threshold
    ? t('cart.freeDone')
    : t('cart.freeLeft', { amount: money(Math.max(0, sum.threshold - sum.subtotal)) });
  foot.appendChild(note);

  const pay = el('a', 'btn btn--wa btn--block');
  pay.href = orderLink();
  pay.target = '_blank';
  pay.rel = 'noopener';
  pay.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-wa"/></svg>';
  pay.appendChild(el('span', null, t('cart.checkout')));
  pay.addEventListener('click', () => {
    track('InitiateCheckout', { value: sum.total, quantity: sum.count });
  });
  foot.appendChild(pay);

  const cod = el('p', 'cart-note');
  cod.textContent = t('cart.codNote');
  foot.appendChild(cod);
}

/** The WhatsApp order message, built from the live cart. */
export function orderLink() {
  const settings = store.get().settings || {};
  const sum = totals();
  const lang = getLang();
  const lines = [];
  lines.push(lang === 'ar' ? 'طلب من BOLD' : 'BOLD order');
  lines.push('————————');
  for (const line of store.get().cart) {
    const product = findProduct(line.id);
    const name = product ? pick(product.name) : line.id;
    const color = product ? colorOf(product, line.color) : null;
    const colorName = color ? pick(color.name) : line.color;
    lines.push(`• ${name} — ${colorName} / ${line.size} × ${line.qty} = ${money(priceOf(product) * line.qty)}`);
  }
  lines.push('————————');
  lines.push(`${t('cart.subtotal')}: ${money(sum.subtotal)}`);
  lines.push(`${t('cart.shipping')}: ${sum.shipping === 0 ? t('cart.free') : money(sum.shipping)}`);
  lines.push(`${t('cart.total')}: ${money(sum.total)}`);
  lines.push('');
  lines.push(lang === 'ar' ? 'الدفع عند الاستلام.' : 'Cash on delivery.');
  lines.push(lang === 'ar' ? 'الاسم:' : 'Name:');
  lines.push(lang === 'ar' ? 'العنوان:' : 'Address:');
  lines.push(lang === 'ar' ? 'الموبايل:' : 'Phone:');
  return waHref(lines.join('\n'));
}

/* ---------- fly to cart ---------- */
export function flyToCart(sourceImg) {
  const target = document.getElementById('navCart') || document.getElementById('cartBtn');
  if (!target || !sourceImg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const from = sourceImg.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dot = document.createElement('img');
  dot.src = sourceImg.currentSrc || sourceImg.src;
  dot.alt = '';
  dot.className = 'fly-dot';
  dot.style.insetInlineStart = `${from.left}px`;
  dot.style.top = `${from.top}px`;
  dot.style.width = `${Math.min(from.width, 54)}px`;
  dot.style.height = `${Math.min(from.height, 66)}px`;
  document.body.appendChild(dot);
  requestAnimationFrame(() => {
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    dot.style.transform = `translate(${dx}px, ${dy}px) scale(.24)`;
    dot.style.opacity = '0.15';
  });
  setTimeout(() => dot.remove(), 820);
}

/* ---------- toast ---------- */
export function toast(message) {
  const wrap = document.getElementById('toastWrap');
  if (!wrap || !message) return;
  const node = el('div', 'toast', message);
  wrap.appendChild(node);
  setTimeout(() => {
    node.style.opacity = '0';
    node.style.transition = 'opacity .3s';
    setTimeout(() => node.remove(), 320);
  }, 2200);
}

/* ---------- add from anywhere ---------- */
export function quickAdd(id, colorId, size, sourceImg) {
  const product = findProduct(id);
  if (!product) return;
  if (product.soldOut) return;
  addToCart(id, colorId, size, 1);
  track('AddToCart', { id, name: pick(product.name), category: product.category, value: priceOf(product), quantity: 1 });
  bumpBadge('cart');
  if (sourceImg) flyToCart(sourceImg);
  toast(t('toast.added'));
}

/* ---------- init ---------- */
export function initCart() {
  drawer = document.getElementById('cartDrawer');
  body = document.getElementById('cartBody');
  foot = document.getElementById('cartFoot');
  fab = document.getElementById('waFab');

  if (drawer) {
    drawer.querySelectorAll('[data-close-drawer]').forEach((b) => b.addEventListener('click', closeCart));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeCart();
    });
  }

  const cartBtn = document.getElementById('cartBtn');
  const navCart = document.getElementById('navCart');
  [cartBtn, navCart].forEach((b) => {
    if (b) b.addEventListener('click', (e) => {
      e.preventDefault();
      openCart();
    });
  });

  renderBadges();
  renderCart();

  store.subscribe((state, changed) => {
    if (changed.includes('cart') || changed.includes('wishlist') || changed.includes('settings')) {
      renderBadges();
      renderCart();
    }
    if (changed.includes('lang')) renderCart();
  });

  store.on('wishlist:toggle', ({ added }) => {
    bumpBadge('wishlist');
    toast(added ? t('toast.wishAdded') : t('toast.wishRemoved'));
  });
}
