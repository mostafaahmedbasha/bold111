/* BOLD — mobile bottom bar: active state and a cart target the fly animation can hit. */
export function initBottomNav() {
  const items = Array.from(document.querySelectorAll('.bottom-nav__item'));
  if (!items.length) return;

  const path = location.pathname.split('/').pop() || 'index.html';
  const params = new URLSearchParams(location.search);

  items.forEach((item) => {
    item.classList.remove('is-active');
    const href = item.getAttribute('href') || '';
    if (href.startsWith('index.html') && path === 'index.html' && params.get('view') !== 'wishlist') {
      if (href === 'index.html') item.classList.add('is-active');
    }
    if (params.get('view') === 'wishlist' && href.includes('view=wishlist')) item.classList.add('is-active');
  });

  // tapping the active tab scrolls back to the top, like a native app
  items.forEach((item) => {
    item.addEventListener('click', (e) => {
      if (item.classList.contains('is-active') && item.tagName === 'A') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
}
