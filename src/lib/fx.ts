// Site-wide 2D effects: particle field, 3D tilt cards, scroll reveals,
// animated counters, progress bars, live "days in the mail" counters.

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function particles() {
  const c = document.getElementById('particles') as HTMLCanvasElement | null;
  if (!c || reduce) return;
  const ctx = c.getContext('2d')!;
  let w = 0, h = 0;
  const mouse = { x: -999, y: -999 };
  const N = Math.min(90, Math.floor(window.innerWidth / 14));
  const pts = Array.from({ length: N }, () => ({
    x: Math.random(), y: Math.random(),
    vx: (Math.random() - 0.5) * 0.0004, vy: (Math.random() - 0.5) * 0.0004,
    r: Math.random() * 1.4 + 0.4,
  }));
  const resize = () => {
    const dpr = Math.min(devicePixelRatio, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) {
      p.x = (p.x + p.vx + 1) % 1; p.y = (p.y + p.vy + 1) % 1;
      const px = p.x * w, py = p.y * h;
      const d = Math.hypot(px - mouse.x, py - mouse.y);
      ctx.beginPath();
      ctx.arc(px, py, p.r + (d < 140 ? 1.2 : 0), 0, Math.PI * 2);
      ctx.fillStyle = d < 140 ? 'rgba(61,245,255,.9)' : 'rgba(150,170,255,.45)';
      ctx.fill();
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j];
      const dx = (a.x - b.x) * w, dy = (a.y - b.y) * h, d = Math.hypot(dx, dy);
      if (d < 120) {
        ctx.strokeStyle = `rgba(120,160,255,${0.12 * (1 - d / 120)})`;
        ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
      }
    }
    requestAnimationFrame(tick);
  };
  tick();
}

function tilt() {
  if (reduce || matchMedia('(hover: none)').matches) return;
  document.querySelectorAll<HTMLElement>('.card').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', `${(x - 0.5) * 18}deg`);
      el.style.setProperty('--rx', `${(0.5 - y) * 18}deg`);
      el.style.setProperty('--mx', `${x * 100}%`);
      el.style.setProperty('--my', `${y * 100}%`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    });
  });
}

function countUp(el: HTMLElement) {
  const target = parseFloat(el.dataset.count || '0');
  const dec = (el.dataset.count || '').includes('.') ? 1 : 0;
  if (reduce) { el.textContent = target.toFixed(dec); return; }
  const t0 = performance.now(), dur = 1800;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
    el.textContent = (target * e).toFixed(dec);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function observe() {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const el = en.target as HTMLElement;
      el.classList.add('in');
      el.querySelectorAll<HTMLElement>('[data-count]').forEach(countUp);
      el.querySelectorAll<HTMLElement>('[data-width]').forEach((b) => (b.style.width = b.dataset.width!));
      io.unobserve(el);
    }
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

function liveDays() {
  document.querySelectorAll<HTMLElement>('[data-sent]').forEach((el) => {
    const d = Math.floor((Date.now() - new Date(el.dataset.sent!).getTime()) / 86_400_000);
    el.textContent = `Day ${Math.max(0, d)}`;
  });
}

function nav() {
  const t = document.querySelector('.nav-toggle');
  const l = document.querySelector('.nav-links');
  t?.addEventListener('click', () => l?.classList.toggle('open'));
}

function lightbox() {
  const dlg = document.getElementById('lightbox') as HTMLDialogElement | null;
  if (!dlg) return;
  const front = dlg.querySelector<HTMLImageElement>('.lb-front')!;
  const back = dlg.querySelector<HTMLImageElement>('.lb-back')!;
  const turn = dlg.querySelector<HTMLButtonElement>('.lb-turn')!;
  const title = dlg.querySelector('.lb-title')!;
  document.querySelectorAll<HTMLElement>('.zoom').forEach((b) => b.addEventListener('click', () => {
    front.src = b.dataset.front!; front.alt = b.dataset.title || '';
    const hasBack = Boolean(b.dataset.back);
    back.src = hasBack ? b.dataset.back! : ''; back.hidden = !hasBack; turn.hidden = !hasBack;
    title.textContent = b.dataset.title || '';
    dlg.classList.remove('flipped');
    dlg.showModal();
  }));
  turn.addEventListener('click', () => dlg.classList.toggle('flipped'));
  dlg.querySelector('.lb-close')!.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

particles(); tilt(); observe(); liveDays(); nav(); lightbox();
