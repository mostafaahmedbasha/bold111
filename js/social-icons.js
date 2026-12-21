/* BOLD — footer social icons, built from settings.social so links live in one place. */
const ICONS = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1.1" fill="currentColor" stroke="none"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 3h2.2c.2 1.7 1.2 3 2.8 3.4v2.2a6 6 0 0 1-2.9-.9v6.1a5.4 5.4 0 1 1-5.4-5.4c.3 0 .6 0 .9.1v2.3a3.1 3.1 0 1 0 2.2 3V3Z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.2h2.4l.4-2.8h-2.8V9.2c0-.8.2-1.4 1.4-1.4h1.5V5.3c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V11H8.2v2.8h2.3V21h3Z"/></svg>',
  whatsapp: '<svg viewBox="0 0 32 32" fill="currentColor"><path d="M16 3.2A12.7 12.7 0 0 0 5.1 22.4L3.2 29l6.8-1.8A12.7 12.7 0 1 0 16 3.2Zm0 2.3a10.4 10.4 0 0 1 0 20.8 10.3 10.3 0 0 1-5.3-1.5l-.4-.2-3.9 1 1-3.7-.2-.4A10.4 10.4 0 0 1 16 5.5Z"/></svg>'
};

const LABELS = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  whatsapp: 'WhatsApp'
};

/** Safe URL check: only http(s) links are rendered. */
function safeUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(String(value), location.href);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch (err) {
    return '';
  }
}

export function socialEntries(social, waLink) {
  const out = [];
  if (!social || typeof social !== 'object') return out;
  for (const key of Object.keys(ICONS)) {
    const url = safeUrl(social[key]);
    if (url) out.push({ key, label: LABELS[key], url, icon: ICONS[key] });
  }
  if (waLink && !out.some((x) => x.key === 'whatsapp')) {
    out.push({ key: 'whatsapp', label: 'WhatsApp', url: waLink, icon: ICONS.whatsapp });
  }
  return out;
}

export function renderSocial(container, entries) {
  if (!container) return;
  container.textContent = '';
  for (const entry of entries) {
    const a = document.createElement('a');
    a.href = entry.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', entry.label);
    a.innerHTML = entry.icon; // static, developer-authored markup only
    container.appendChild(a);
  }
}
