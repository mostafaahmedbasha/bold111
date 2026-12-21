/* BOLD — product page: gallery, options, size chart, related, SEO tags. */
import { store } from './store.js';
import { loadData, initChrome } from './app.js';
import { t, pick, money, categoryName, getLang } from './i18n.js';
import { addToCart, openCart, toast, bumpBadge, waHref } from './cart.js';
import { track } from './tracking.js';
import { observeReveals } from './products.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function setMeta(name, content, attr = 'name') {
  let tag = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function isSoldOut(product) {
  if (product.soldOut) return true;
  const sizes = product.sizes || [];
  const out = product.soldOutSizes || [];
  return sizes.length > 0 && sizes.every((s) => out.includes(s));
}

function renderNotFound() {
  const root = document.getElementById('productRoot');
  if (!root) return;
  root.textContent = '';
  const box = el('div', 'empty');
  box.style.margin = '40px 0';
  box.appendChild(el('strong', null, t('product.notFound')));
  const back = el('a', 'btn btn--ghost', t('product.back'));
  back.href = 'index.html#products';
  back.style.marginTop = '16px';
  box.appendChild(back);
  root.appendChild(box);
  document.title = `BOLD — ${t('product.notFound')}`;
}

function renderProduct(product) {
  const state = { color: (product.colors[0] && product.colors[0].id) || '', size: '', image: 0 };
  const soldOut = isSoldOut(product);

  document.title = `BOLD — ${pick(product.name)}`;
  setMeta('description', pick(product.desc).slice(0, 155));
  setMeta('og:title', `BOLD — ${pick(product.name)}`, 'property');
  setMeta('og:description', pick(product.desc).slice(0, 155), 'property');
  setMeta('og:type', 'product', 'property');
  const firstImage = (product.colors[0] && product.colors[0].images && product.colors[0].images[0]) || 'images/placeholder-hoodie.svg';
  setMeta('og:image', new URL(firstImage, location.href).href, 'property');
  setMeta('og:url', location.href, 'property');

  const crumbCat = document.getElementById('crumbCat');
  if (crumbCat) {
    crumbCat.textContent = '';
    const link = el('a', null, categoryName(product.category));
    link.href = `index.html#products`;
    link.addEventListener('click', () => store.setFilters({ category: product.category }));
    crumbCat.appendChild(link);
  }

  const title = document.getElementById('productTitle');
  if (title) title.textContent = pick(product.name);

  const price = document.getElementById('productPrice');
  if (price) price.textContent = money(product.price);
  const compare = document.getElementById('productCompare');
  if (compare) {
    if (product.compareAt && Number(product.compareAt) > Number(product.price)) {
      compare.hidden = false;
      compare.textContent = money(product.compareAt);
    } else {
      compare.hidden = true;
    }
  }

  const desc = document.getElementById('productDesc');
  if (desc) desc.textContent = pick(product.desc);

  /* gallery */
  const mainBox = document.getElementById('galleryMain');
  const thumbs = document.getElementById('galleryThumbs');
  const mainImg = el('img');
  mainImg.alt = pick(product.name);
  mainImg.width = 800; mainImg.height = 1000;

  const images = () => {
    const color = (product.colors || []).find((c) => c.id === state.color);
    const list = (color && color.images) || [];
    return list.length ? list : ['images/placeholder-hoodie.svg'];
  };

  const paint = () => {
    const list = images();
    const src = list[Math.min(state.image, list.length - 1)] || list[0];
    mainImg.src = src;
    if (mainBox) {
      mainBox.classList.remove('skeleton');
      if (!mainBox.contains(mainImg)) mainBox.appendChild(mainImg);
    }
    if (thumbs) {
      thumbs.textContent = '';
      list.forEach((image, i) => {
        const b = el('button', 'gallery__thumb');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(i === state.image));
        b.setAttribute('aria-label', `${t('a11y.gallery')} ${i + 1}`);
        const im = el('img');
        im.src = image;
        im.alt = '';
        im.loading = 'lazy';
        b.appendChild(im);
        b.addEventListener('click', () => {
          state.image = i;
          paint();
        });
        thumbs.appendChild(b);
      });
    }
  };
  paint();

  /* colours */
  const colorPick = document.getElementById('colorPick');
  const colorName = document.getElementById('colorName');
  const paintColor = () => {
    const color = (product.colors || []).find((c) => c.id === state.color);
    if (colorName) colorName.textContent = color ? pick(color.name) : '';
    if (colorPick) {
      colorPick.textContent = '';
      (product.colors || []).forEach((c) => {
        const sw = el('button', 'swatch swatch--lg');
        sw.type = 'button';
        sw.style.background = c.hex;
        sw.setAttribute('aria-pressed', String(c.id === state.color));
        sw.setAttribute('aria-label', pick(c.name));
        sw.title = pick(c.name);
        sw.addEventListener('click', () => {
          state.color = c.id;
          state.image = 0;
          paintColor();
          paint();
        });
        colorPick.appendChild(sw);
      });
    }
  };
  paintColor();

  /* sizes */
  const sizePick = document.getElementById('sizePick');
  const sizeHint = document.getElementById('sizeHint');
  if (sizePick) {
    sizePick.textContent = '';
    (product.sizes || []).forEach((size) => {
      const out = (product.soldOutSizes || []).includes(size) || soldOut;
      const b = el('button', 'chip', size);
      b.type = 'button';
      b.style.minWidth = '58px';
      b.style.height = '46px';
      b.style.justifyContent = 'center';
      b.setAttribute('aria-pressed', 'false');
      if (out) {
        b.disabled = true;
        b.style.opacity = '.38';
        b.style.textDecoration = 'line-through';
      }
      b.addEventListener('click', () => {
        state.size = size;
        sizePick.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        if (sizeHint) sizeHint.textContent = size;
      });
      sizePick.appendChild(b);
    });
  }

  /* add to cart */
  const addBtn = document.getElementById('addBtn');
  if (addBtn) {
    if (soldOut) {
      addBtn.disabled = true;
      const span = addBtn.querySelector('span');
      if (span) span.textContent = t('product.soldOut');
    } else {
      addBtn.addEventListener('click', () => {
        if (!state.size) {
          toast(t('product.pickSizeFirst'));
          sizePick?.querySelector('.chip:not([disabled])')?.focus();
          return;
        }
        addToCart(product.id, state.color, state.size, 1);
        track('AddToCart', { id: product.id, name: pick(product.name), category: product.category, value: product.price, quantity: 1 });
        bumpBadge('cart');
        toast(t('product.added'));
        openCart();
      });
    }
  }

  /* WhatsApp sizing help */
  const help = document.getElementById('waHelp');
  if (help) {
    const msg = getLang() === 'ar'
      ? `عايز مساعدة في مقاس ${pick(product.name)}`
      : `I need sizing help with ${pick(product.name)}`;
    help.href = waHref(msg);
  }

  /* specs */
  const specs = document.getElementById('specList');
  if (specs) {
    specs.textContent = '';
    const rows = [];
    if (product.fabric) rows.push(`${t('product.fabric')}: ${pick(product.fabric)}`);
    if (product.fit) rows.push(`${t('product.fit')}: ${pick(product.fit)}`);
    rows.push(`${t('product.sizes')}: ${(product.sizes || []).join(' · ')}`);
    rows.push(`${t('product.colors')}: ${(product.colors || []).map((c) => pick(c.name)).join(' · ')}`);
    rows.forEach((text) => specs.appendChild(el('li', null, text)));
  }

  /* size chart */
  const chart = document.getElementById('sizeChart');
  if (chart) {
    chart.textContent = '';
    const caption = el('caption', null, t('product.sizeChart'));
    chart.appendChild(caption);
    const head = el('tr');
    ['المقاس', 'الصدر', 'الطول', 'الكم'].forEach((label, i) => {
      const th = el('th', null, getLang() === 'ar' ? label : ['Size', 'Chest', 'Length', 'Sleeve'][i]);
      head.appendChild(th);
    });
    const thead = el('thead');
    thead.appendChild(head);
    chart.appendChild(thead);
    const tbody = el('tbody');
    (product.sizeChart || []).forEach((row) => {
      const tr = el('tr');
      tr.appendChild(el('th', null, row.size));
      tr.appendChild(el('td', null, `${row.chest} ${getLang() === 'ar' ? 'سم' : 'cm'}`));
      tr.appendChild(el('td', null, `${row.length} ${getLang() === 'ar' ? 'سم' : 'cm'}`));
      tr.appendChild(el('td', null, `${row.sleeve} ${getLang() === 'ar' ? 'سم' : 'cm'}`));
      tbody.appendChild(tr);
    });
    chart.appendChild(tbody);
  }

  const care = document.getElementById('careBody');
  if (care) care.textContent = pick(product.care) || t('product.careText');
  const shipping = document.getElementById('shippingBody');
  if (shipping) shipping.textContent = t('product.shippingText');

  /* related */
  const related = document.getElementById('relatedGrid');
  if (related) {
    related.textContent = '';
    const list = (store.get().products || [])
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 4);
    const fallback = (store.get().products || []).filter((p) => p.id !== product.id).slice(0, 4);
    const items = list.length ? list : fallback;
    for (const item of items) {
      const card = el('article', 'card reveal');
      const media = el('a', 'card__media');
      media.href = `product.html?id=${encodeURIComponent(item.id)}`;
      const img = el('img', 'card__img');
      img.src = (item.colors[0] && item.colors[0].images && item.colors[0].images[0]) || 'images/placeholder-hoodie.svg';
      img.alt = pick(item.name);
      img.loading = 'lazy';
      img.width = 600; img.height = 750;
      media.appendChild(img);
      const body = el('div', 'card__body');
      const name = el('a', 'card__title', pick(item.name));
      name.href = media.href;
      const meta = el('div', 'card__meta');
      meta.appendChild(el('span', 'card__price', money(item.price)));
      body.append(name, meta);
      card.append(media, body);
      related.appendChild(card);
    }
    observeReveals(related);
  }

  track('ViewContent', {
    id: product.id,
    name: pick(product.name),
    category: product.category,
    value: product.price
  });
}


async function boot() {
  try {
    await loadData();
  } catch (err) {
    console.error(err);
    renderNotFound();
    return;
  }
  initChrome();

  const id = new URLSearchParams(location.search).get('id');
  const product = (store.get().products || []).find((p) => p.id === id);
  if (!product) {
    renderNotFound();
    return;
  }
  renderProduct(product);

  store.subscribe((state, changed) => {
    if (changed.includes('lang')) renderProduct(product);
  });
}

boot();
