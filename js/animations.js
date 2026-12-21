/* BOLD — the motion layer: marquee, hero parallax, reveal. All of it is optional. */
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Announcement marquee: duplicate the text so the loop is seamless. */
export function initMarquee(items) {
  const track = document.getElementById('announceTrack');
  const bar = document.getElementById('announce');
  if (!track || !bar) return;
  track.textContent = '';

  const list = (items || []).filter(Boolean);
  if (!list.length) {
    bar.hidden = true;
    return;
  }

  const build = () => {
    track.textContent = '';
    for (let copy = 0; copy < 2; copy++) {
      list.forEach((text) => {
        const span = document.createElement('span');
        span.className = 'announce__item';
        span.appendChild(document.createTextNode(text));
        const dot = document.createElement('span');
        dot.className = 'announce__dot';
        span.appendChild(dot);
        track.appendChild(span);
      });
    }
  };

  build();
  // keep the loop speed even when the text is short
  const width = track.scrollWidth / 2;
  track.style.animationDuration = `${Math.max(18, Math.round(width / 55))}s`;
}

/** Hero "B" drifts at 0.15x the scroll speed. */
export function initParallax() {
  const b = document.getElementById('heroB');
  if (!b || reduced()) return;
  let ticking = false;
  const update = () => {
    const y = window.scrollY || window.pageYOffset || 0;
    if (y < 900) b.style.transform = `translate(-50%, calc(-50% + ${(y * 0.15).toFixed(1)}px))`;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
  update();
}

export function initAnimations(items) {
  initMarquee(items);
  initParallax();
}
