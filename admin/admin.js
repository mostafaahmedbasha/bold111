/* BOLD admin — everything writes to the GitHub repo through github.js. */
import { GitHub } from './github.js';

const KEY = 'bold.admin.v1';
const PRODUCTS = 'data/products.json';
const SETTINGS = 'data/settings.json';
const PAGES = 'data/pages.json';

const state = {
  gh: null,
  products: [],
  productsSha: null,
  settings: null,
  settingsSha: null,
  pages: [],
  pagesSha: null,
  categories: [],
  editing: null
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function toast(message, bad) {
  const wrap = $('#toastWrap');
  const node = el('div', `toast${bad ? ' toast--bad' : ''}`, message);
  wrap.appendChild(node);
  setTimeout(() => node.remove(), 3200);
}

function setStatus(ok, text) {
  const chip = $('#statusChip');
  const label = $('#statusText');
  chip.className = `chip ${ok ? 'chip--ok' : 'chip--bad'}`;
  label.textContent = text;
}

/* ---------- credentials ---------- */
function loadCreds() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (err) { return null; }
}
function saveCreds(creds) {
  try { localStorage.setItem(KEY, JSON.stringify(creds)); } catch (err) { /* private mode */ }
}

/* ---------- connect ---------- */
async function connect() {
  const creds = {
    owner: $('#owner').value.trim(),
    repo: $('#repo').value.trim(),
    branch: $('#branch').value.trim() || 'main',
    token: $('#token').value.trim()
  };
  if (!creds.owner || !creds.repo || !creds.token) {
    toast('كمّل بيانات الريبو والتوكن', true);
    return;
  }
  const btn = $('#connectBtn');
  btn.disabled = true;
  btn.textContent = 'بيتصل…';
  try {
    const gh = new GitHub(creds);
    const info = await gh.test();
    state.gh = gh;
    saveCreds(creds);
    setStatus(true, `${info.repo} · ${info.branch}`);
    await loadAll();
    $('#connectView').hidden = true;
    $('#appView').hidden = false;
    $('#signOutBtn').hidden = false;
    toast('اتصل');
  } catch (err) {
    console.error(err.message);
    setStatus(false, 'فشل الاتصال');
    toast(err.status === 401 ? 'التوكن مرفوض (401)' : `مشكلة: ${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'اتصل واختبر';
  }
}

async function loadAll() {
  const [products, settings, pages] = await Promise.all([
    state.gh.getJSON(PRODUCTS),
    state.gh.getJSON(SETTINGS),
    state.gh.getJSON(PAGES)
  ]);
  state.products = products.data || [];
  state.productsSha = products.sha;
  state.settings = settings.data || {};
  state.settingsSha = settings.sha;
  state.pages = pages.data || [];
  state.pagesSha = pages.sha;
  state.categories = (state.settings.categories || []).slice();

  renderProducts();
  renderCategories();
  renderSettings();
  renderPages();
}

/* ---------- products ---------- */
function renderProducts() {
  const list = $('#productsList');
  list.textContent = '';
  $('#productsHint').textContent = `${state.products.length} منتج`;

  state.products.forEach((product, index) => {
    const card = el('div', 'card');
    const row = el('div', 'card__row');
    const img = el('img', 'card__thumb');
    img.src = `../${(product.colors && product.colors[0] && product.colors[0].images && product.colors[0].images[0]) || 'images/placeholder-hoodie.svg'}`;
    img.alt = '';
    img.addEventListener('error', () => { img.src = '../images/placeholder-hoodie.svg'; });

    const mid = el('div');
    mid.appendChild(el('p', 'card__title', product.name && product.name.ar ? product.name.ar : product.id));
    mid.appendChild(el('p', 'card__meta', `${product.category} · ${product.price} ج.م · ${(product.colors || []).length} ألوان${product.soldOut ? ' · خلص' : ''}`));

    const actions = el('div', 'card__actions');
    const edit = el('button', 'btn btn--ghost btn--sm', 'تعديل');
    edit.type = 'button';
    edit.addEventListener('click', () => openProductEditor(index));
    const del = el('button', 'btn btn--danger btn--sm', 'حذف');
    del.type = 'button';
    del.addEventListener('click', () => removeProduct(index));
    actions.append(edit, del);

    row.append(img, mid, actions);
    card.appendChild(row);
    list.appendChild(card);
  });
}

function field(labelText, input) {
  const wrap = el('div', 'field');
  const label = el('label', null, labelText);
  wrap.append(label, input);
  return wrap;
}

function input(value, opts = {}) {
  const node = el('input', 'input');
  node.value = value == null ? '' : value;
  if (opts.type) node.type = opts.type;
  if (opts.dir) node.dir = opts.dir;
  if (opts.placeholder) node.placeholder = opts.placeholder;
  return node;
}

function textarea(value, rows = 5) {
  const node = el('textarea', 'textarea');
  node.value = value == null ? '' : value;
  node.rows = rows;
  return node;
}

function openProductEditor(index) {
  state.editing = index;
  const isNew = index === -1;
  const product = isNew ? {
    id: `product-${Date.now()}`,
    category: 'oversized',
    name: { ar: '', en: '' },
    desc: { ar: '', en: '' },
    price: 0,
    compareAt: 0,
    sizes: ['S', 'M', 'L', 'XL'],
    soldOutSizes: [],
    colors: [{ id: 'black', name: { ar: 'أسود', en: 'Black' }, hex: '#151517', images: [] }],
    fabric: { ar: '', en: '' },
    fit: { ar: '', en: '' },
    sizeChart: [],
    soldOut: false,
    new: true,
    created: new Date().toISOString().slice(0, 10)
  } : JSON.parse(JSON.stringify(state.products[index]));

  const box = $('#productEditor');
  box.hidden = false;
  box.textContent = '';

  const card = el('div', 'card');
  card.appendChild(el('h3', 'panel__title', isNew ? 'منتج جديد' : 'تعديل منتج'));

  const slug = input(product.id, { dir: 'ltr' });
  const cat = el('select', 'select');
  ['oversized', 'boxy', 'zip', 'classic'].forEach((value) => {
    const option = el('option', null, value);
    option.value = value;
    if (product.category === value) option.selected = true;
    cat.appendChild(option);
  });
  const price = input(product.price, { type: 'number', dir: 'ltr' });
  const compare = input(product.compareAt || '', { type: 'number', dir: 'ltr' });
  const nameAr = input(product.name && product.name.ar);
  const nameEn = input(product.name && product.name.en, { dir: 'ltr' });
  const descAr = textarea(product.desc && product.desc.ar, 4);
  const descEn = textarea(product.desc && product.desc.en, 4);
  const fabricAr = input(product.fabric && product.fabric.ar);
  const fabricEn = input(product.fabric && product.fabric.en, { dir: 'ltr' });
  const fitAr = input(product.fit && product.fit.ar);
  const fitEn = input(product.fit && product.fit.en, { dir: 'ltr' });
  const sizes = input((product.sizes || []).join(', '), { dir: 'ltr', placeholder: 'S, M, L, XL' });
  const soldSizes = input((product.soldOutSizes || []).join(', '), { dir: 'ltr', placeholder: 'XL, XXL' });
  const isSoldOut = el('input');
  isSoldOut.type = 'checkbox';
  isSoldOut.checked = Boolean(product.soldOut);
  const isNewFlag = el('input');
  isNewFlag.type = 'checkbox';
  isNewFlag.checked = Boolean(product.new);

  const grid = el('div', 'grid2');
  grid.append(field('Slug (id)', slug), field('القسم', cat), field('السعر', price), field('السعر قبل الخصم', compare));
  card.appendChild(grid);

  const gridNames = el('div', 'grid2');
  gridNames.append(field('الاسم — عربي', nameAr), field('Name — English', nameEn));
  card.appendChild(gridNames);

  const gridDesc = el('div', 'grid2');
  gridDesc.append(field('الوصف — عربي', descAr), field('Description — English', descEn));
  card.appendChild(gridDesc);

  const gridFabric = el('div', 'grid2');
  gridFabric.append(field('الخامة — عربي', fabricAr), field('Fabric — English', fabricEn));
  card.appendChild(gridFabric);

  const gridFit = el('div', 'grid2');
  gridFit.append(field('القَصّة — عربي', fitAr), field('Fit — English', fitEn));
  card.appendChild(gridFit);

  const gridSizes = el('div', 'grid2');
  gridSizes.append(field('المقاسات (بفاصلة)', sizes), field('مقاسات خلصت', soldSizes));
  card.appendChild(gridSizes);

  const flags = el('div', 'row-inline');
  const soldLabel = el('label', 'row-inline');
  soldLabel.append(isSoldOut, el('span', 'note', 'المنتج خلص'));
  const newLabel = el('label', 'row-inline');
  newLabel.append(isNewFlag, el('span', 'note', 'جديد'));
  flags.append(soldLabel, newLabel);
  card.appendChild(flags);

  card.appendChild(el('div', 'sep'));

  /* colours + images */
  card.appendChild(el('p', 'card__title', 'الألوان والصور'));
  const colorsBox = el('div', 'swatches');
  const colorRows = [];

  const addColorRow = (color) => {
    const row = el('div', 'color-item');
    const picker = el('input');
    picker.type = 'color';
    picker.value = color.hex || '#151517';
    const right = el('div');
    const nameRow = el('div', 'grid2');
    const arInput = input(color.name && color.name.ar);
    const enInput = input(color.name && color.name.en, { dir: 'ltr' });
    nameRow.append(field('اللون — عربي', arInput), field('Colour — English', enInput));
    right.appendChild(nameRow);

    const thumbs = el('div', 'thumbs');
    const images = (color.images || []).slice();

    const paintThumbs = () => {
      thumbs.textContent = '';
      images.forEach((src, i) => {
        const box = el('div', 'thumb');
        const im = el('img');
        im.src = `../${src}`;
        im.alt = '';
        const rm = el('button', null, '×');
        rm.type = 'button';
        rm.title = 'حذف الصورة';
        rm.addEventListener('click', () => {
          images.splice(i, 1);
          paintThumbs();
        });
        box.append(im, rm);
        thumbs.appendChild(box);
      });
      const label = el('label', 'upload', '+');
      const file = el('input');
      file.type = 'file';
      file.accept = 'image/*';
      file.addEventListener('change', async () => {
        const picked = file.files && file.files[0];
        if (!picked) return;
        try {
          label.textContent = '…';
          const path = await uploadImage(picked, 'images/products', `${slug.value || product.id}-${(enInput.value || 'colour').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${images.length + 1}`, 1200);
          images.push(path);
          paintThumbs();
          toast('الصورة اترفعت');
        } catch (err) {
          console.error(err.message);
          toast(`فشل رفع الصورة: ${err.message}`, true);
          label.textContent = '+';
        }
      });
      label.appendChild(file);
      thumbs.appendChild(label);
    };
    paintThumbs();
    right.appendChild(thumbs);

    row.append(picker, right);
    colorsBox.appendChild(row);
    colorRows.push({ picker, arInput, enInput, images });
  };

  (product.colors || []).forEach(addColorRow);
  card.appendChild(colorsBox);

  const addColor = el('button', 'btn btn--ghost btn--sm', '+ لون');
  addColor.type = 'button';
  addColor.addEventListener('click', () => addColorRow({ hex: '#151517', name: { ar: '', en: '' }, images: [] }));
  card.appendChild(addColor);

  card.appendChild(el('div', 'sep'));

  const actions = el('div', 'row-inline');
  const save = el('button', 'btn', 'حفظ المنتج');
  save.type = 'button';
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const updated = {
        id: slug.value.trim() || product.id,
        category: cat.value,
        name: { ar: nameAr.value.trim(), en: nameEn.value.trim() },
        desc: { ar: descAr.value.trim(), en: descEn.value.trim() },
        price: Number(price.value) || 0,
        compareAt: compare.value ? Number(compare.value) : undefined,
        sizes: sizes.value.split(',').map((s) => s.trim()).filter(Boolean),
        soldOutSizes: soldSizes.value.split(',').map((s) => s.trim()).filter(Boolean),
        colors: colorRows.map((row, i) => ({
          id: (row.enInput.value || `color-${i + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          name: { ar: row.arInput.value.trim(), en: row.enInput.value.trim() },
          hex: row.picker.value,
          images: row.images.slice()
        })),
        fabric: { ar: fabricAr.value.trim(), en: fabricEn.value.trim() },
        fit: { ar: fitAr.value.trim(), en: fitEn.value.trim() },
        sizeChart: product.sizeChart || [],
        soldOut: isSoldOut.checked,
        new: isNewFlag.checked,
        created: product.created,
        featured: product.featured
      };
      if (state.editing === -1) state.products.unshift(updated);
      else state.products[state.editing] = updated;

      const res = await state.gh.putJSON(PRODUCTS, state.products, `BOLD admin: ${state.editing === -1 ? 'add' : 'update'} ${updated.id}`, state.productsSha);
      state.productsSha = res.content && res.content.sha;
      renderProducts();
      box.hidden = true;
      toast('المنتج اتحفظ');
    } catch (err) {
      console.error(err.message);
      toast(`مشكلة في الحفظ: ${err.message}`, true);
    } finally {
      save.disabled = false;
    }
  });

  const cancel = el('button', 'btn btn--ghost', 'إلغاء');
  cancel.type = 'button';
  cancel.addEventListener('click', () => { box.hidden = true; });

  actions.append(save, cancel);
  card.appendChild(actions);
  box.appendChild(card);
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function removeProduct(index) {
  const product = state.products[index];
  if (!product) return;
  if (!confirm(`تحذف ${product.name && product.name.ar ? product.name.ar : product.id}؟`)) return;
  try {
    const next = state.products.slice();
    next.splice(index, 1);
    const res = await state.gh.putJSON(PRODUCTS, next, `BOLD admin: remove ${product.id}`, state.productsSha);
    state.products = next;
    state.productsSha = res.content && res.content.sha;
    renderProducts();
    toast('اتحذف');
  } catch (err) {
    toast(`مشكلة في الحذف: ${err.message}`, true);
  }
}

/* ---------- image compression + upload ---------- */
async function uploadImage(file, folder, baseName, maxWidth) {
  if (file.size > 10 * 1024 * 1024) throw new Error('الصورة أكبر من 10MB');
  const dataUrl = await compress(file, maxWidth, 0.82);
  const base64 = dataUrl.split(',')[1];
  const path = `${folder}/${baseName}-${Date.now().toString(36)}.jpg`;
  await state.gh.putBinary(path, base64, `BOLD admin: upload ${path}`);
  return path;
}

function compress(file, maxWidth, quality) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('الصورة مش مقروءة')); };
    img.src = url;
  });
}

/* ---------- categories ---------- */
function renderCategories() {
  const box = $('#categoriesList');
  box.textContent = '';
  state.categories.forEach((category, index) => {
    const card = el('div', 'card');
    const row = el('div', 'card__row');
    const img = el('img', 'card__thumb');
    img.src = `../${category.image || 'images/placeholder-hoodie.svg'}`;
    img.alt = '';
    const mid = el('div');
    mid.appendChild(el('p', 'card__title', category.name ? category.name.ar : category.id));
    mid.appendChild(el('p', 'card__meta', category.id));
    const actions = el('div', 'card__actions');
    const label = el('label', 'btn btn--ghost btn--sm', 'صورة');
    const file = el('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.style.display = 'none';
    file.addEventListener('change', async () => {
      const picked = file.files && file.files[0];
      if (!picked) return;
      try {
        category.image = await uploadImage(picked, 'images/categories', category.id, 800);
        img.src = `../${category.image}`;
        toast('الصورة اتغيرت — دوس حفظ');
      } catch (err) {
        toast(`فشل: ${err.message}`, true);
      }
    });
    label.appendChild(file);
    actions.appendChild(label);
    row.append(img, mid, actions);
    card.appendChild(row);

    const names = el('div', 'grid2');
    const ar = input(category.name && category.name.ar);
    const en = input(category.name && category.name.en, { dir: 'ltr' });
    ar.addEventListener('input', () => { category.name = Object.assign({}, category.name, { ar: ar.value }); });
    en.addEventListener('input', () => { category.name = Object.assign({}, category.name, { en: en.value }); });
    names.append(field('الاسم — عربي', ar), field('Name — English', en));
    card.appendChild(names);
    box.appendChild(card);
  });
}

async function saveCategories() {
  try {
    state.settings.categories = state.categories;
    const res = await state.gh.putJSON(SETTINGS, state.settings, 'BOLD admin: update categories', state.settingsSha);
    state.settingsSha = res.content && res.content.sha;
    toast('الأقسام اتحفظت');
  } catch (err) {
    toast(`مشكلة: ${err.message}`, true);
  }
}

/* ---------- settings ---------- */
function renderSettings() {
  const box = $('#settingsForm');
  box.textContent = '';
  const s = state.settings;

  const card = el('div', 'card');
  card.appendChild(el('p', 'card__title', 'واتساب'));

  const waNumber = input(s.whatsapp && s.whatsapp.number, { dir: 'ltr', placeholder: '201234567890' });
  const waAr = textarea(s.whatsapp && s.whatsapp.message && s.whatsapp.message.ar, 3);
  const waEn = textarea(s.whatsapp && s.whatsapp.message && s.whatsapp.message.en, 3);
  card.append(
    field('رقم الواتساب (بكود الدولة، من غير +)', waNumber),
    field('رسالة البداية — عربي', waAr),
    field('Starting message — English', waEn)
  );
  card.appendChild(el('p', 'note', 'الرقم بيتنضف تلقائيًا: المسافات والرموز بتتشال، ولو بيبدأ بـ 0 بيتحول لـ 20.'));

  const saveWa = el('button', 'btn btn--sm', 'حفظ الواتساب');
  saveWa.type = 'button';
  saveWa.addEventListener('click', async () => {
    s.whatsapp = { number: waNumber.value.trim(), message: { ar: waAr.value.trim(), en: waEn.value.trim() } };
    await saveSettings('whatsapp');
  });
  card.appendChild(saveWa);
  box.appendChild(card);

  const shipCard = el('div', 'card');
  shipCard.appendChild(el('p', 'card__title', 'الشحن'));
  const fee = input(s.shipping && s.shipping.fee, { type: 'number', dir: 'ltr' });
  const threshold = input(s.shipping && s.shipping.freeThreshold, { type: 'number', dir: 'ltr' });
  const shipGrid = el('div', 'grid2');
  shipGrid.append(field('سعر الشحن (ج.م)', fee), field('شحن مجاني فوق (ج.م)', threshold));
  shipCard.appendChild(shipGrid);
  const saveShip = el('button', 'btn btn--sm', 'حفظ الشحن');
  saveShip.type = 'button';
  saveShip.addEventListener('click', async () => {
    s.shipping = { fee: Number(fee.value) || 0, freeThreshold: Number(threshold.value) || 0 };
    await saveSettings('shipping');
  });
  shipCard.appendChild(saveShip);
  box.appendChild(shipCard);

  const annCard = el('div', 'card');
  annCard.appendChild(el('p', 'card__title', 'الشريط المتحرك'));
  const enabled = el('input');
  enabled.type = 'checkbox';
  enabled.checked = !(s.announcement && s.announcement.enabled === false);
  const enabledLabel = el('label', 'row-inline');
  enabledLabel.append(enabled, el('span', 'note', 'مفعّل'));
  annCard.appendChild(enabledLabel);

  const items = ((s.announcement && s.announcement.items) || []).map((item) => ({ ar: item.ar || '', en: item.en || '' }));
  const itemsBox = el('div');
  const paintItems = () => {
    itemsBox.textContent = '';
    items.forEach((item, i) => {
      const grid = el('div', 'grid2');
      const ar = input(item.ar);
      const en = input(item.en, { dir: 'ltr' });
      ar.addEventListener('input', () => { item.ar = ar.value; });
      en.addEventListener('input', () => { item.en = en.value; });
      grid.append(field(`عربي ${i + 1}`, ar), field(`English ${i + 1}`, en));
      itemsBox.appendChild(grid);
    });
  };
  paintItems();
  annCard.appendChild(itemsBox);
  const addItem = el('button', 'btn btn--ghost btn--sm', '+ سطر');
  addItem.type = 'button';
  addItem.addEventListener('click', () => { items.push({ ar: '', en: '' }); paintItems(); });
  annCard.appendChild(addItem);
  const saveAnn = el('button', 'btn btn--sm', 'حفظ الشريط');
  saveAnn.type = 'button';
  saveAnn.addEventListener('click', async () => {
    s.announcement = { enabled: enabled.checked, items: items.filter((i) => i.ar || i.en) };
    await saveSettings('announcement');
  });
  annCard.appendChild(saveAnn);
  box.appendChild(annCard);

  const socialCard = el('div', 'card');
  socialCard.appendChild(el('p', 'card__title', 'السوشيال'));
  const ig = input(s.social && s.social.instagram, { dir: 'ltr' });
  const tt = input(s.social && s.social.tiktok, { dir: 'ltr' });
  const fb = input(s.social && s.social.facebook, { dir: 'ltr' });
  socialCard.append(field('Instagram', ig), field('TikTok', tt), field('Facebook', fb));
  const saveSocial = el('button', 'btn btn--sm', 'حفظ السوشيال');
  saveSocial.type = 'button';
  saveSocial.addEventListener('click', async () => {
    s.social = { instagram: ig.value.trim(), tiktok: tt.value.trim(), facebook: fb.value.trim() };
    await saveSettings('social');
  });
  socialCard.appendChild(saveSocial);
  box.appendChild(socialCard);

  const trackCard = el('div', 'card');
  trackCard.appendChild(el('p', 'card__title', 'البيكسلات'));
  const meta = input(s.tracking && s.tracking.metaPixel, { dir: 'ltr' });
  const tiktok = input(s.tracking && s.tracking.tiktokPixel, { dir: 'ltr' });
  trackCard.append(field('Meta Pixel ID', meta), field('TikTok Pixel ID', tiktok));
  trackCard.appendChild(el('p', 'note', 'لو فاضيين، مفيش أي سكربت بيتحمّل. الأحداث: ViewContent, AddToCart, InitiateCheckout, Contact.'));
  const saveTrack = el('button', 'btn btn--sm', 'حفظ البيكسلات');
  saveTrack.type = 'button';
  saveTrack.addEventListener('click', async () => {
    s.tracking = { metaPixel: meta.value.trim(), tiktokPixel: tiktok.value.trim() };
    await saveSettings('tracking');
  });
  trackCard.appendChild(saveTrack);
  box.appendChild(trackCard);
}

async function saveSettings(part) {
  try {
    state.settings.updated = new Date().toISOString().slice(0, 10);
    const res = await state.gh.putJSON(SETTINGS, state.settings, `BOLD admin: update ${part}`, state.settingsSha);
    state.settingsSha = res.content && res.content.sha;
    toast('اتحفظ');
  } catch (err) {
    toast(`مشكلة: ${err.message}`, true);
  }
}

/* ---------- pages ---------- */
function renderPages() {
  const box = $('#pagesList');
  box.textContent = '';
  state.pages.forEach((page, index) => {
    const card = el('div', 'card');
    const row = el('div', 'card__row');
    const mid = el('div');
    mid.appendChild(el('p', 'card__title', page.title ? page.title.ar : page.slug));
    mid.appendChild(el('p', 'card__meta', `${page.slug} · ${page.updated || ''}`));
    const actions = el('div', 'card__actions');
    const edit = el('button', 'btn btn--ghost btn--sm', 'تعديل');
    edit.type = 'button';
    edit.addEventListener('click', () => openPageEditor(index));
    actions.appendChild(edit);
    row.append(mid, actions);
    card.appendChild(row);
    box.appendChild(card);
  });
}

function openPageEditor(index) {
  const page = state.pages[index];
  const box = $('#pageEditor');
  box.hidden = false;
  box.textContent = '';

  const card = el('div', 'card');
  card.appendChild(el('h3', 'panel__title', page.slug));
  const titleAr = input(page.title && page.title.ar);
  const titleEn = input(page.title && page.title.en, { dir: 'ltr' });
  const bodyAr = textarea(page.body && page.body.ar, 10);
  const bodyEn = textarea(page.body && page.body.en, 10);

  const titles = el('div', 'grid2');
  titles.append(field('العنوان — عربي', titleAr), field('Title — English', titleEn));
  card.append(titles, field('النص — عربي', bodyAr), field('Body — English', bodyEn));
  card.appendChild(el('p', 'note', 'المتغيرات المتاحة: {freeThreshold} {fee} {whatsapp}. النص بيتعرض كنص عادي، مش HTML.'));

  const save = el('button', 'btn', 'حفظ الصفحة');
  save.type = 'button';
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const next = state.pages.slice();
      next[index] = Object.assign({}, page, {
        title: { ar: titleAr.value.trim(), en: titleEn.value.trim() },
        body: { ar: bodyAr.value, en: bodyEn.value },
        updated: new Date().toISOString().slice(0, 10)
      });
      const res = await state.gh.putJSON(PAGES, next, `BOLD admin: update page ${page.slug}`, state.pagesSha);
      state.pages = next;
      state.pagesSha = res.content && res.content.sha;
      renderPages();
      box.hidden = true;
      toast('الصفحة اتحفظت');
    } catch (err) {
      toast(`مشكلة: ${err.message}`, true);
    } finally {
      save.disabled = false;
    }
  });
  const cancel = el('button', 'btn btn--ghost', 'إلغاء');
  cancel.type = 'button';
  cancel.addEventListener('click', () => { box.hidden = true; });
  const actions = el('div', 'row-inline');
  actions.append(save, cancel);
  card.appendChild(actions);
  box.appendChild(card);
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- boot ---------- */
function init() {
  $('#connectBtn').addEventListener('click', connect);
  $('#addProductBtn').addEventListener('click', () => openProductEditor(-1));
  $('#saveCategoriesBtn').addEventListener('click', saveCategories);
  $('#saveSettingsBtn').addEventListener('click', () => saveSettings('settings'));

  $$('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      $$('.tab').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      $$('.panel').forEach((panel) => panel.classList.toggle('is-on', panel.id === `panel-${tab.dataset.tab}`));
    });
  });

  $('#signOutBtn').addEventListener('click', () => {
    localStorage.removeItem(KEY);
    location.reload();
  });

  const creds = loadCreds();
  if (creds) {
    $('#owner').value = creds.owner || '';
    $('#repo').value = creds.repo || '';
    $('#branch').value = creds.branch || 'main';
    $('#token').value = creds.token || '';
    state.gh = new GitHub(creds);
    setStatus(true, `${creds.owner}/${creds.repo}`);
    loadAll().then(() => {
      $('#connectView').hidden = true;
      $('#appView').hidden = false;
      $('#signOutBtn').hidden = false;
    }).catch((err) => {
      setStatus(false, 'محتاج إعادة اتصال');
      console.error(err.message);
    });
  }
}

init();
