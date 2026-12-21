/* BOLD — pixels load only when the IDs exist in settings.json.
   Events: ViewContent, AddToCart, InitiateCheckout, Contact. No Purchase, no PII. */

let ready = false;
const queue = [];

function injectMeta(id) {
  if (!id || window.fbq) return;
  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v;
    s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq('init', id);
}

function injectTikTok(id) {
  if (!id || window.ttq) return;
  /* eslint-disable */
  !(function (w, d, t) {
    w.TiktokAnalyticsObject = t;
    var ttq = (w[t] = w[t] || []);
    ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
    ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
    for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
    ttq.load = function (e) {
      var s = d.createElement('script');
      s.async = true; s.src = 'https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=' + e;
      var f = d.getElementsByTagName('script')[0]; f.parentNode.insertBefore(s, f);
    };
    ttq.load(id); ttq.page();
  })(window, document, 'ttq');
  /* eslint-enable */
}

export function initTracking(settings) {
  const cfg = (settings && settings.tracking) || {};
  const meta = String(cfg.metaPixel || '').trim();
  const tiktok = String(cfg.tiktokPixel || '').trim();
  if (/^\d{6,20}$/.test(meta)) injectMeta(meta);
  if (/^[A-Z0-9]{8,30}$/i.test(tiktok)) injectTikTok(tiktok);
  ready = true;
  while (queue.length) {
    const [name, data] = queue.shift();
    send(name, data);
  }
}

function send(name, data) {
  try {
    if (window.fbq) window.fbq('track', name, data || {});
    if (window.ttq) window.ttq.track(name === 'InitiateCheckout' ? 'InitiateCheckout' : name, data || {});
  } catch (err) { /* pixels must never break the page */ }
}

/** Fire a standard event. Only ids, names and values — never personal data. */
export function track(name, data) {
  const clean = {};
  if (data) {
    if (data.id) clean.content_id = String(data.id);
    if (data.name) clean.content_name = String(data.name);
    if (data.category) clean.content_category = String(data.category);
    if (data.value != null) { clean.value = Number(data.value) || 0; clean.currency = 'EGP'; }
    if (data.quantity != null) clean.num_items = Number(data.quantity) || 0;
  }
  if (!ready) { queue.push([name, clean]); return; }
  send(name, clean);
}
