/* BOLD — info pages: plain text in, safe paragraphs out, no HTML injection. */
import { store } from './store.js';
import { loadData, initChrome } from './app.js';
import { t, pick, money } from './i18n.js';
import { waHref, normalizePhone } from './cart.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

/** Replace {freeThreshold}, {fee}, {whatsapp} — the only templating pages get. */
function fill(text) {
  const settings = store.get().settings || {};
  const ship = settings.shipping || {};
  const phone = normalizePhone((settings.whatsapp && settings.whatsapp.number) || '');
  const wa = phone ? `+${phone}` : '';
  return String(text || '')
    .replace(/\{freeThreshold\}/g, money(ship.freeThreshold || 0))
    .replace(/\{fee\}/g, money(ship.fee || 0))
    .replace(/\{whatsapp\}/g, wa);
}

function renderBody(container, text) {
  container.textContent = '';
  const blocks = String(text || '').split(/\n{2,}/);
  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const lines = trimmed.split('\n');
    if (lines.length > 1 && lines.every((line) => /^[-•*]\s+/.test(line.trim()))) {
      const ul = el('ul', 'spec-list');
      lines.forEach((line) => ul.appendChild(el('li', null, fill(line.replace(/^[-•*]\s+/, '')))));
      container.appendChild(ul);
    } else {
      const p = el('p', null, fill(trimmed));
      p.style.whiteSpace = 'pre-line';
      container.appendChild(p);
    }
  }
}

async function boot() {
  try {
    await loadData();
  } catch (err) {
    console.error(err);
    document.getElementById('pageTitle').textContent = t('misc.error');
    return;
  }
  initChrome();

  const slug = new URLSearchParams(location.search).get('slug') || 'about';
  const pages = store.get().pages || [];
  const page = pages.find((p) => p.slug === slug);

  const titleEl = document.getElementById('pageTitle');
  const bodyEl = document.getElementById('pageBody');
  const updatedEl = document.getElementById('pageUpdated');
  const linksEl = document.getElementById('pageLinks');

  if (!page) {
    document.title = `BOLD — ${t('pages.notFound')}`;
    titleEl.textContent = t('pages.notFound');
    bodyEl.textContent = '';
    const back = el('a', 'btn btn--ghost', t('pages.back'));
    back.href = 'index.html';
    bodyEl.appendChild(back);
    return;
  }

  const paint = () => {
    document.title = `BOLD — ${pick(page.title)}`;
    titleEl.textContent = pick(page.title);
    if (updatedEl) {
      updatedEl.textContent = page.updated ? `${t('pages.updated')}: ${page.updated}` : '';
    }
    renderBody(bodyEl, pick(page.body));
  };
  paint();

  if (linksEl) {
    linksEl.textContent = '';
    for (const item of pages) {
      if (item.slug === page.slug) continue;
      const a = el('a', null, pick(item.title));
      a.href = `page.html?slug=${encodeURIComponent(item.slug)}`;
      linksEl.appendChild(a);
    }
  }

  store.subscribe((state, changed) => {
    if (changed.includes('lang')) paint();
  });
}

boot();
