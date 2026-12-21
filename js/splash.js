/* BOLD — splash: once per session, skipped when motion is reduced, never blocks. */
const KEY = 'bold.splash.seen';

export function initSplash() {
  const el = document.getElementById('splash');
  if (!el) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch (err) { seen = false; }

  if (seen || reduced) {
    el.remove();
    return;
  }

  document.body.classList.add('is-locked');
  try { sessionStorage.setItem(KEY, '1'); } catch (err) { /* private mode */ }

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    el.classList.add('is-done');
    document.body.classList.remove('is-locked');
    setTimeout(() => el.remove(), 500);
  };

  setTimeout(finish, 900);
  // guarantee: whatever happens, it is gone within 3s
  setTimeout(finish, 3000);
  el.addEventListener('click', finish);
}
