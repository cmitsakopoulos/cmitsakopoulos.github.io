// Small, dependency-free motion layer. Everything degrades to the static page.
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function reveals() {
  const els = document.querySelectorAll<HTMLElement>('.reveal');
  if (reduce() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((e) => io.observe(e));
}

// Numbers in [data-count] count up from zero the first time they are seen ("≈169k" keeps its prefix/suffix).
function counters() {
  const els = document.querySelectorAll<HTMLElement>('[data-count]');
  if (reduce()) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const el = e.target as HTMLElement;
      const m = (el.textContent ?? '').match(/^(\D*)([\d.]+)(.*)$/);
      if (!m) continue;
      const [, pre, num, post] = m;
      const target = parseFloat(num), dp = (num.split('.')[1] ?? '').length, t0 = performance.now(), dur = 1400;
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 4);
        el.textContent = pre + (target * ease).toFixed(dp) + post;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.6 });
  els.forEach((e) => io.observe(e));
}

// Cursor spotlight on cards: one delegated listener, CSS does the drawing.
function spotlight() {
  if (!matchMedia('(hover: hover)').matches) return;
  document.addEventListener('pointermove', (ev) => {
    const card = (ev.target as Element | null)?.closest?.<HTMLElement>('.card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${ev.clientX - r.left}px`);
    card.style.setProperty('--my', `${ev.clientY - r.top}px`);
  }, { passive: true });
}

function header() {
  const h = document.querySelector<HTMLElement>('header[data-site]');
  if (!h) return;
  const on = () => h.toggleAttribute('data-scrolled', scrollY > 8);
  on();
  addEventListener('scroll', on, { passive: true });
}

export function initMotion() {
  reveals();
  counters();
  spotlight();
  header();
}
