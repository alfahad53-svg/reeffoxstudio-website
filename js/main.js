/* Reef Fox Studio - interactions */
(() => {
  'use strict';
  const doc = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- scroll: progress bar, nav state, statement, process ---------- */
  const nav = $('#nav'), bar = $('.progress span');
  const statement = $('#statement');
  const process = $('#process');
  const steps = $$('.step');
  let words = [];
  if (statement) {
    const text = statement.textContent.trim();
    statement.textContent = '';
    statement.setAttribute('aria-label', text);
    words = text.split(/\s+/).map((w, i, a) => {
      const s = document.createElement('span');
      s.className = 'w'; s.setAttribute('aria-hidden', 'true');
      s.textContent = w + (i < a.length - 1 ? ' ' : '');
      statement.appendChild(s);
      return s;
    });
  }
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let ticking = false;
  function onScroll() {
    const y = scrollY, max = doc.scrollHeight - innerHeight;
    bar.style.setProperty('--scroll', max > 0 ? (y / max).toFixed(4) : 0);
    nav.classList.toggle('is-scrolled', y > 24);
    const vh = innerHeight;
    if (statement) {
      const r = statement.getBoundingClientRect();
      const p = reduce ? 1 : clamp((vh * 0.86 - r.top) / (r.height + vh * 0.32));
      const n = Math.round(p * words.length);
      for (let i = 0; i < words.length; i++) {
        const on = i < n;
        if (words[i]._on !== on) { words[i]._on = on; words[i].classList.toggle('on', on); }
      }
    }
    if (process) {
      const r = process.getBoundingClientRect();
      const p = reduce ? 1 : clamp((vh * 0.78 - r.top) / (r.height * 0.9 + 1));
      process.style.setProperty('--p', p.toFixed(3));
      steps.forEach((s, i) => s.classList.toggle('is-lit', p >= (i + 0.15) / steps.length || reduce));
    }
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- active nav link ---------- */
  const links = $$('.nav__links a');
  const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const so = new IntersectionObserver((es) => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => so.observe(s));

  /* ---------- mobile menu ---------- */
  const burger = $('#burger');
  function setMenu(open) {
    nav.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    doc.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
  links.forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- magnetic buttons + button glow ---------- */
  if (canHover && !reduce) {
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        el.style.setProperty('--px', x + 'px'); el.style.setProperty('--py', y + 'px');
        el.style.setProperty('--bx', ((x - r.width / 2) * 0.22).toFixed(1) + 'px');
        el.style.setProperty('--by', ((y - r.height / 2) * 0.32).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--bx', '0px'); el.style.setProperty('--by', '0px'); });
    });
    /* card spotlight */
    $$('.card').forEach(c => c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  }

  /* ---------- copy email ---------- */
  const copyBtn = $('#copy'), toast = $('#toast');
  copyBtn && copyBtn.addEventListener('click', async () => {
    const email = 'support@reeffoxstudio.com';
    try { await navigator.clipboard.writeText(email); }
    catch (_) { const t = document.createElement('textarea'); t.value = email; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (__) {} t.remove(); }
    toast.classList.add('show'); copyBtn.firstElementChild.textContent = 'Copied';
    setTimeout(() => { toast.classList.remove('show'); copyBtn.firstElementChild.textContent = 'Copy'; }, 1900);
  });

  /* ---------- hero: low-poly mesh (echoes the faceted fox) ---------- */
  const cv = $('#mesh'); if (!cv) return;
  const ctx = cv.getContext('2d', { alpha: false });
  const hero = $('.hero'), fox = $('#fox'), art = $('.hero__art');
  let W = 0, H = 0, dpr = 1, pts = [], cols = 0, rows = 0, tris = [];
  const mouse = { x: 0.7, y: 0.4, tx: 0.7, ty: 0.4, active: false };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function build() {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cell = W < 700 ? 96 : 128;
    cols = Math.ceil(W / cell) + 2; rows = Math.ceil(H / cell) + 2;
    const cw = W / (cols - 2), ch = H / (rows - 2);
    seed = 7; pts = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const edge = i === 0 || j === 0 || i === cols - 1 || j === rows - 1;
      pts.push({
        bx: (i - 1) * cw + (edge ? 0 : (rnd() - .5) * cw * .62),
        by: (j - 1) * ch + (edge ? 0 : (rnd() - .5) * ch * .62),
        ph: rnd() * 6.283, sp: .25 + rnd() * .45, am: 6 + rnd() * 12
      });
    }
    tris = [];
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      const flip = (i + j) % 2 === 0;
      const t = flip ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]];
      t.forEach(v => tris.push({ v, k: rnd(), ph: rnd() * 6.283 }));
    }
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function draw(t) {
    // pointer easing (auto-drift when no pointer)
    if (!mouse.active) { mouse.tx = .66 + Math.sin(t * .00018) * .22; mouse.ty = .42 + Math.cos(t * .00023) * .22; }
    mouse.x = lerp(mouse.x, mouse.tx, .045); mouse.y = lerp(mouse.y, mouse.ty, .045);
    const sx = mouse.x * W, sy = mouse.y * H, R = Math.max(W, H) * .5;
    const s = reduce ? 0 : t * .001;
    const px = pts.map(p => [p.bx + Math.sin(s * p.sp + p.ph) * p.am, p.by + Math.cos(s * p.sp * .9 + p.ph) * p.am]);
    ctx.fillStyle = '#04100f'; ctx.fillRect(0, 0, W, H);
    for (const tr of tris) {
      const A = px[tr.v[0]], B = px[tr.v[1]], C = px[tr.v[2]];
      const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3;
      const dist = Math.hypot(cx - sx, cy - sy) / R;
      const glow = Math.max(0, 1 - dist); const g2 = glow * glow;
      const shimmer = reduce ? 0 : Math.sin(s * .6 + tr.ph) * .5 + .5;
      const lum = .22 + tr.k * .5 + shimmer * .22;
      // base teal facets, warmed toward orange near the pointer light
      const r = 6 + lum * 26 + g2 * 255 * (.16 + tr.k * .22);
      const gg = 28 + lum * 76 + g2 * 120 * (.1 + tr.k * .12);
      const b = 34 + lum * 82 - g2 * 14;
      ctx.fillStyle = 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')';
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,210,220,' + (0.035 + g2 * .08).toFixed(3) + ')'; ctx.lineWidth = .6; ctx.stroke();
    }
  }

  let raf = 0, visible = true;
  function loop(t) { draw(t); raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0; }
  function start() { if (!raf && !reduce) raf = requestAnimationFrame(loop); }
  build();
  draw(0);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); draw(performance.now()); }, 150); });
  if (!reduce) start();

  /* pointer light + fox tilt parallax */
  if (canHover && !reduce) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      mouse.active = true; mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = (e.clientY - r.top) / r.height;
      const nx = mouse.tx - .5, ny = mouse.ty - .5;
      fox.style.transform = 'translate3d(' + (nx * 26).toFixed(1) + 'px,' + (ny * 20).toFixed(1) + 'px,0) rotateY(' + (nx * 10).toFixed(2) + 'deg) rotateX(' + (-ny * 8).toFixed(2) + 'deg)';
    });
    hero.addEventListener('pointerleave', () => { mouse.active = false; fox.style.transform = ''; });
    fox.style.transition = 'transform .9s cubic-bezier(.16,1,.3,1)';
    art.style.perspective = '900px';
  }
  /* gentle scroll parallax on hero art */
  if (!reduce) {
    addEventListener('scroll', () => {
      const y = scrollY; if (y > innerHeight) return;
      art.style.translate = '0 ' + (y * .12).toFixed(1) + 'px';
    }, { passive: true });
  }
})();
