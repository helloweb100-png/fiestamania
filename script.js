/* ==========================================================
   FiestaMania Lab — script.js
   JS puro como núcleo. anime.js 3.2.2 es solo una mejora opcional.
   ========================================================== */

/* Número de WhatsApp (10 dígitos, sin 52). Si queda vacío, se ocultan los botones de envío. */
const WHATSAPP = "8110316297";

(function () {
  'use strict';

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const html = document.documentElement;
  const hasAnime = () => typeof window.anime === 'function';
  const waURL = (msg) => 'https://wa.me/52' + WHATSAPP + '?text=' + encodeURIComponent(msg);
  const money = (n) => '$' + Math.round(n).toLocaleString('es-MX');

  /* ---------- WhatsApp: enlaces y ocultar si no hay número ---------- */
  function initWhatsApp() {
    if (!WHATSAPP) {
      $$('[data-wa]').forEach((a) => a.classList.add('wa-off'));
      ['#waFloat', '#sendBtn', '#labCta', '#calcCta'].forEach((s) => { const e = $(s); if (e) e.classList.add('wa-off'); });
      return;
    }
    $$('[data-wa]').forEach((a) => {
      a.href = waURL(a.getAttribute('data-wa'));
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---------- Cargador ---------- */
  let ready = false;
  function finishLoader() {
    if (ready) return;
    ready = true;
    const l = $('#loader');
    if (l) {
      l.classList.add('out');
      setTimeout(() => { l.classList.add('done'); }, 650);
    }
    html.classList.remove('loading');
    document.dispatchEvent(new Event('fm:ready'));
  }
  function initLoader() {
    const fill = $('#lFill'), num = $('#lNum'), msg = $('#lMsg'), bar = $('.l-bar');
    if (!fill) { finishLoader(); return; }
    const msgs = ['Mezclando colores neón…', 'Afinando pulseras LED…', 'Imprimiendo tu nombre…'];
    let lastMsg = -1;
    const set = (v) => {
      v = Math.round(clamp(v, 0, 100));
      fill.style.width = v + '%';
      num.textContent = String(v).padStart(3, '0');
      if (bar) bar.style.setProperty('--lx', (v * 2.4) + 'px');
      const mi = Math.min(2, Math.floor(v / 34));
      if (mi !== lastMsg) { lastMsg = mi; msg.textContent = msgs[mi]; }
    };
    set(0);
    const DUR = RM ? 300 : 1600;
    const done = () => { set(100); setTimeout(finishLoader, 150); };
    if (hasAnime() && !RM) {
      const o = { v: 0 };
      window.anime({ targets: o, v: 100, duration: DUR, easing: 'easeInOutQuad', update: () => set(o.v), complete: done });
    } else {
      const t0 = performance.now();
      (function step(t) {
        const p = clamp((t - t0) / DUR);
        set(p * 100);
        if (p < 1) requestAnimationFrame(step); else done();
      })(t0);
    }
    setTimeout(finishLoader, 2200); // tope duro
  }

  /* ---------- Revelados con IO + respaldo por geometría ---------- */
  function onReveal(el) {
    el.classList.add('is-in');
    $$('[data-count]', el).forEach(countUp);
    $$('[data-money]', el).forEach(moneyUp);
    const rf = $('#ringFill', el);
    if (rf) rf.style.strokeDashoffset = '31.4';
  }
  function countUp(el) {
    if (el._done) return; el._done = true;
    const end = parseFloat(el.dataset.count), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    if (RM) { el.textContent = pre + end + suf; return; }
    const t0 = performance.now(), D = 1400;
    (function step(t) {
      const p = clamp((t - t0) / D), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(end * e) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function moneyUp(el) {
    if (el._done) return; el._done = true;
    const end = parseFloat(el.dataset.money);
    if (RM) return;
    const t0 = performance.now(), D = 1600;
    (function step(t) {
      const p = clamp((t - t0) / D), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e).toLocaleString('es-MX');
      if (p < 1) requestAnimationFrame(step); else el.textContent = end.toLocaleString('es-MX');
    })(t0);
  }
  const revealEls = $$('.reveal');
  function revealGeo() {
    const vh = window.innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) onReveal(el);
    });
  }
  function initReveal() {
    const rf = $('#ringFill'); if (rf) rf.style.strokeDashoffset = '314';
    $$('[data-money]').forEach((e) => { if (!RM) e.textContent = '0'; });
    $$('[data-count]').forEach((e) => { if (!RM) e.textContent = (e.dataset.pre || '') + '0' + (e.dataset.suf || ''); });
    if (RM) { revealEls.forEach(onReveal); return; }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { onReveal(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.15 });
      revealEls.forEach((el) => io.observe(el));
    }
    setTimeout(revealGeo, 2000);
    setTimeout(revealGeo, 4500);
  }

  /* ---------- Motor de scroll (--p) ---------- */
  const scrubs = $$('[data-scrub]').map((el) => ({ el, mode: el.dataset.scrub, p: -1 }));
  const stepsCol = $('.steps-col');
  if (stepsCol) scrubs.push({ el: stepsCol, mode: 'line', p: -1 });
  const handlers = new Map();
  function scrubUpdate() {
    const vh = window.innerHeight;
    scrubs.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      let p;
      if (s.mode === 'pin') p = clamp(-r.top / Math.max(1, r.height - vh));
      else if (s.mode === 'out') p = clamp(-r.top / Math.max(1, r.height));
      else if (s.mode === 'line') p = clamp((vh * 0.62 - r.top) / Math.max(1, r.height));
      else p = clamp((vh - r.top) / (vh + r.height));
      if (Math.abs(p - s.p) > 0.0005 || p === 0 || p === 1) {
        if (p !== s.p) s.el.style.setProperty('--p', p.toFixed(4));
        s.p = p;
        const h = handlers.get(s.el);
        if (h) h(p);
      }
    });
  }

  /* ---------- Encabezado, progreso, menú ---------- */
  let lastY = 0, menuOpen = false;
  const hdr = $('#hdr'), progress = $('#progress');
  function headerUpdate() {
    const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max) : 0) + ')';
    if (hdr && !menuOpen) {
      if (y > lastY + 6 && y > 220) hdr.classList.add('hide');
      else if (y < lastY - 6 || y < 120) hdr.classList.remove('hide');
    }
    lastY = y;
  }
  function initMenu() {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    const set = (open) => {
      menuOpen = open;
      b.setAttribute('aria-expanded', open);
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.hidden = !open;
      html.style.overflow = open ? 'hidden' : '';
      if (open && hdr) hdr.classList.remove('hide');
    };
    b.addEventListener('click', () => set(!menuOpen));
    $$('a', m).forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) set(false); });
    window.addEventListener('resize', () => { if (innerWidth >= 1024 && menuOpen) set(false); });
  }

  /* ---------- Hero: texto, rotador, ecualizador ---------- */
  function initHero() {
    // Letras del H1
    let idx = 0;
    $$('.split').forEach((sp) => {
      const words = sp.textContent.trim().split(/\s+/);
      sp.textContent = '';
      words.forEach((w, wi) => {
        const wd = document.createElement('span'); wd.className = 'wd';
        Array.from(w).forEach((c) => {
          const ch = document.createElement('span'); ch.className = 'ch'; ch.textContent = c;
          ch.style.setProperty('--i', idx++); wd.appendChild(ch);
        });
        sp.appendChild(wd);
        if (wi < words.length - 1) sp.appendChild(document.createTextNode(' '));
      });
      sp.appendChild(document.createTextNode(' '));
      idx += 4;
    });
    // Ecualizador
    const eq = $('.eq');
    if (eq) for (let i = 0; i < 24; i++) { const b = document.createElement('i'); b.style.setProperty('--k', i % 9 + (i % 4) * 2); eq.appendChild(b); }
    // Rotador
    const rot = $('#rot'); if (!rot) return;
    const ws = $$('.rot-w', rot);
    let cur = 0;
    const fit = () => { const w = ws[cur].offsetWidth; if (w) rot.style.width = (w + 4) + 'px'; };
    rot.dataset.on = '1';
    ws[0].classList.add('cur');
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    const mark = () => { rot.classList.remove('mark'); void rot.offsetWidth; rot.classList.add('mark'); };
    document.addEventListener('fm:ready', () => { setTimeout(mark, 900); });
    if (RM) return;
    setInterval(() => {
      if (document.hidden || !ready) return;
      const prev = ws[cur]; cur = (cur + 1) % ws.length; const next = ws[cur];
      prev.classList.remove('cur'); prev.classList.add('out');
      next.classList.add('cur');
      fit(); mark();
      setTimeout(() => {
        prev.style.transition = 'none'; prev.classList.remove('out'); void prev.offsetWidth; prev.style.transition = '';
      }, 700);
    }, 2200);
    // Anillo 3D: inclinación con el puntero
    const hero = $('#inicio'), tilt = $('#ringTilt');
    if (hero && tilt) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        tilt.style.setProperty('--ry', (x * 20).toFixed(1) + 'deg');
        tilt.style.setProperty('--rx', (-6 - y * 20).toFixed(1) + 'deg');
      });
      hero.addEventListener('pointerleave', () => { tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '-6deg'); });
    }
  }

  /* ---------- Confeti (hero + estallido) ---------- */
  const COLORS = ['#FFDC1F', '#FF2D9B', '#2EE6FF', '#B6FF3B', '#FFFFFF'];
  function shape(ctx, p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
    if (p.s === 0) ctx.fillRect(-p.z / 2, -p.z / 4, p.z, p.z / 2);
    else if (p.s === 1) { ctx.beginPath(); ctx.arc(0, 0, p.z / 2.4, 0, 6.2832); ctx.fill(); }
    else {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const r = i % 2 ? p.z / 6 : p.z / 2, a = i * Math.PI / 4; ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r); }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function initConfetti() {
    const cv = $('#confeti'); if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d'), hero = $('#inicio');
    let W = 0, H = 0, parts = [], running = false, mouse = { x: -999, y: -999 };
    const size = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const make = (n) => Array.from({ length: n }, () => ({
      bx: Math.random() * W, y: Math.random() * H, vy: 0.3 + Math.random() * 0.9, amp: 10 + Math.random() * 30,
      f: 0.5 + Math.random() * 1.2, ph: Math.random() * 6.28, z: 8 + Math.random() * 12, s: Math.floor(Math.random() * 3),
      c: COLORS[Math.floor(Math.random() * COLORS.length)], rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.05, ox: 0, oy: 0, x: 0
    }));
    size();
    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
      parts.forEach((p) => {
        if (!RM) {
          p.y -= p.vy; if (p.y < -20) p.y = H + 20;
          p.rot += p.vr;
        }
        p.x = p.bx + Math.sin(t / 1000 * p.f + p.ph) * p.amp + p.ox;
        const dx = p.x - mouse.x, dy = p.y + p.oy - mouse.y, d = Math.hypot(dx, dy);
        if (d < 120 && d > 0.1) { const f = (120 - d) * 0.06; p.ox += dx / d * f; p.oy += dy / d * f; }
        p.ox *= 0.96; p.oy *= 0.96;
        const sy = p.y; p.y += p.oy; ctx.globalAlpha = 0.9; shape(ctx, p); p.y = sy;
      });
      ctx.globalAlpha = 1;
    };
    const loop = (t) => { if (!running) return; draw(t); requestAnimationFrame(loop); };
    const build = () => { size(); parts = make(RM ? 20 : (window.innerWidth < 720 ? 40 : 70)); };
    build();
    if (RM) { draw(0); window.addEventListener('resize', () => { build(); draw(0); }); return; }
    const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
    const stop = () => { running = false; };
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting && !document.hidden) ? start() : stop())).observe(hero);
    else start();
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
    const mv = (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    hero.addEventListener('pointermove', mv);
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });
  }
  function initBurst() {
    const btn = $('#burstBtn'), cv = $('#burst'); if (!btn || !cv || RM) return;
    const ctx = cv.getContext('2d'); let parts = [], run = false;
    const loop = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      parts.forEach((p) => {
        p.vy += 0.28; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 0.012;
        ctx.globalAlpha = Math.max(0, p.life); shape(ctx, p);
      });
      ctx.globalAlpha = 1;
      parts = parts.filter((p) => p.life > 0 && p.y < cv.height + 40);
      if (parts.length) requestAnimationFrame(loop); else { run = false; ctx.clearRect(0, 0, cv.width, cv.height); }
    };
    btn.addEventListener('click', () => {
      cv.width = window.innerWidth; cv.height = window.innerHeight;
      const r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (let i = 0; i < 140; i++) {
        const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 12;
        parts.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, z: 8 + Math.random() * 12, s: Math.floor(Math.random() * 3), c: COLORS[Math.floor(Math.random() * COLORS.length)], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, life: 1 });
      }
      if (!run) { run = true; requestAnimationFrame(loop); }
    });
  }

  /* ---------- Manifiesto ---------- */
  function initMani() {
    const h = $('.mani-txt'), sec = $('#manifiesto'); if (!h || !sec) return;
    const words = [];
    (function walk(node, key) {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span'); s.className = 'w' + (key ? ' key' : ''); s.textContent = t; words.push(s); frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n, n.tagName === 'B');
      });
    })(h, false);
    const cta = $('#maniCta');
    handlers.set(sec, (p) => {
      const q = clamp((p - 0.04) / 0.82), n = words.length;
      words.forEach((w, i) => w.classList.toggle('on', q > i / n));
      if (cta) cta.classList.toggle('on', p > 0.93);
    });
    if (RM) words.forEach((w) => w.classList.add('on'));
  }

  /* ---------- Catálogo (scroll horizontal anclado) ---------- */
  function initCatalog() {
    const sec = $('#catalogo'), track = $('#catTrack'); if (!sec || !track) return;
    const now = $('#catNow'), count = $$('.cp', track).length;
    const setup = () => {
      const on = window.innerWidth >= 900 && !RM;
      if (on) {
        const view = $('.cat-view', sec), gut = parseFloat(getComputedStyle(view).paddingLeft) || 0;
        sec.classList.add('pin');
        const max = Math.max(0, track.scrollWidth - (window.innerWidth - gut * 2));
        sec.style.setProperty('--max', max);
        sec.style.height = (window.innerHeight + max) + 'px';
      } else { sec.classList.remove('pin'); sec.style.height = ''; }
    };
    setup();
    window.addEventListener('resize', setup);
    window.addEventListener('load', setup);
    handlers.set(sec, (p) => { if (now) now.textContent = String(Math.min(count, Math.floor(p * count * 0.999) + 1)).padStart(2, '0'); });
  }

  /* ---------- Scroll-expand ---------- */
  function initExpand() {
    const sec = $('#detalle'), frame = $('#frame'), cta = $('#expCta'); if (!sec || !frame) return;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    handlers.set(sec, (p) => {
      if (RM) return;
      const e = ease(clamp(p / 0.6));
      frame.style.setProperty('--iy', ((1 - e) * 32).toFixed(2) + 'vh');
      frame.style.setProperty('--ix', ((1 - e) * 22).toFixed(2) + 'vw');
      frame.style.setProperty('--r', ((1 - e) * 36).toFixed(1) + 'px');
      frame.style.setProperty('--z', (1.15 - 0.15 * e).toFixed(3));
      frame.style.setProperty('--e', e.toFixed(3));
      frame.style.setProperty('--eo', clamp((e - 0.35) / 0.5).toFixed(3));
      if (cta) cta.classList.toggle('on', p > 0.78);
    });
  }

  /* ---------- Laboratorio ---------- */
  function initLab() {
    const svg = $('#labSvg'); if (!svg) return;
    const st = { prod: 'gorra', pname: 'Gorra trucker', color: '#FF2D9B', cname: 'Rosa neón', font: 'script', fname: 'Script' };
    const nom = $('#labNombre'), ev = $('#labEvento'), qty = $('#labQty'), cta = $('#labCta');
    const K = { script: 0.44, neon: 0.7, elegante: 0.5 };
    const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
    function render() {
      const name = nom.value.trim() || 'Valeria', evt = ev.value.trim() || 'Mis XV · 14 feb';
      svg.dataset.font = st.font;
      svg.style.setProperty('--pc', st.color);
      svg.style.setProperty('--tx', lum(st.color) > 0.62 ? '#0B1033' : '#FFFFFF');
      $$('.tn', svg).forEach((t) => { t.textContent = name; t.setAttribute('font-size', Math.max(12, Math.min(+t.dataset.base, +t.dataset.w / (name.length * K[st.font]))).toFixed(1)); });
      $$('.te', svg).forEach((t) => { t.textContent = evt; t.setAttribute('font-size', Math.max(8, Math.min(+t.dataset.base, +t.dataset.w / (evt.length * K[st.font] * 0.95))).toFixed(1)); });
      const msg = 'Hola FiestaMania, quiero cotizar: ' + st.pname + ', color ' + st.cname + ', texto «' + name + ' · ' + evt + '», estilo ' + st.fname + ', cantidad ' + (qty.value || 'por definir') + '.';
      if (cta && WHATSAPP) { cta.href = waURL(msg); cta.target = '_blank'; cta.rel = 'noopener'; }
    }
    // pestañas
    const tabs = $$('[role=tab]', $('#labForm'));
    const pick = (t, focus) => {
      tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
      st.prod = t.dataset.prod; st.pname = t.dataset.name;
      $$('.prod', svg).forEach((g) => g.classList.toggle('is-on', g.id === 'p-' + st.prod));
      $('#stageLbl').textContent = st.pname;
      if (focus) t.focus();
      if (hasAnime() && !RM) window.anime({ targets: svg, translateY: [-16, 0], duration: 800, easing: 'easeOutElastic(1, .6)' });
      render();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); pick(tabs[(i + 1) % tabs.length], true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); pick(tabs[(i - 1 + tabs.length) % tabs.length], true); }
      });
    });
    // colores
    const sws = $$('#swatches button');
    sws.forEach((b) => b.addEventListener('click', () => {
      sws.forEach((x) => x.setAttribute('aria-checked', x === b));
      st.color = b.dataset.color; st.cname = b.dataset.name; $('#swName').textContent = b.dataset.name; render();
    }));
    // fuentes
    const fts = $$('#fonts button');
    fts.forEach((b) => b.addEventListener('click', () => {
      fts.forEach((x) => x.setAttribute('aria-pressed', x === b));
      st.font = b.dataset.font; st.fname = b.dataset.name; render();
    }));
    [nom, ev, qty].forEach((i) => i.addEventListener('input', render));
    $('#party').addEventListener('change', (e) => $('#stage').classList.toggle('party', e.target.checked));
    $('#labReset').addEventListener('click', () => {
      nom.value = ''; ev.value = ''; qty.value = '';
      pick(tabs[0]); sws[0].click(); fts[0].click(); $('#party').checked = false; $('#stage').classList.remove('party');
    });
    render();
  }

  /* ---------- Ocasiones ---------- */
  function initOcasiones() {
    const items = $$('.ocx'); if (!items.length) return;
    const act = (li) => items.forEach((x) => {
      const on = x === li; x.classList.toggle('is-active', on);
      $('.oc-head', x).setAttribute('aria-expanded', on);
    });
    const desk = () => window.matchMedia('(min-width:900px) and (hover:hover)').matches;
    items.forEach((li) => {
      $('.oc-head', li).addEventListener('click', () => act(li));
      $('.oc-head', li).addEventListener('focus', () => act(li));
      li.addEventListener('mouseenter', () => { if (desk()) act(li); });
    });
  }

  /* ---------- Calculadora ---------- */
  function initCalc() {
    const root = $('#calc'); if (!root) return;
    const DATA = {
      stickers: { name: 'stickers (planilla 10.5 × 14 cm)', desc: 'Planilla de 10.5 × 14 cm, impresa a todo color con corte individual.', tiers: [[50, 15], [100, 12], [200, 11]] },
      calendario: { name: 'calendarios exfoliadores', desc: 'Tamaño carta, respaldo de cartón, impreso a todo color, taco día por día.', tiers: [[50, 67], [100, 60], [250, 56], [500, 53], [1000, 49]] },
      gorras: { name: 'gorras con frente blanco impresas', desc: 'Gorra con frente blanco, impresión incluida, varios colores de gorra. Este precio aplica desde 50 piezas; desde 1 pieza el precio cambia.', tiers: [[50, 30], [100, 30], [200, 30], [500, 30]] }
    };
    let key = 'stickers', idx = 0, shown = 0, anim = 0;
    const range = $('#calcRange'), qtyO = $('#calcQty'), unit = $('#calcUnit'), total = $('#calcTotal'), steps = $('#calcSteps'), desc = $('#calcDesc'), cta = $('#calcCta');
    const tabs = $$('[role=tab]', root);
    function paint(tween) {
      const d = DATA[key], t = d.tiers[idx], tot = t[0] * t[1];
      qtyO.textContent = t[0].toLocaleString('es-MX') + (key === 'gorras' ? '+ pzas' : ' pzas');
      unit.textContent = '$' + t[1] + ' c/u';
      cancelAnimationFrame(anim);
      if (RM || !tween) { total.textContent = money(tot); shown = tot; }
      else {
        const from = shown, t0 = performance.now();
        (function step(n) { const p = clamp((n - t0) / 450), e = 1 - Math.pow(1 - p, 3); shown = from + (tot - from) * e; total.textContent = money(shown); if (p < 1) anim = requestAnimationFrame(step); else shown = tot; })(t0);
      }
      if (WHATSAPP) {
        cta.href = waURL('Hola FiestaMania, quiero cotizar ' + d.name + ': ' + t[0] + ' piezas a $' + t[1] + ' c/u (total estimado ' + money(tot) + ').');
        cta.target = '_blank'; cta.rel = 'noopener';
      }
    }
    function load(k) {
      key = k; idx = 0; const d = DATA[k];
      range.max = d.tiers.length - 1; range.value = 0; range.disabled = d.tiers.length < 2;
      desc.textContent = d.desc;
      steps.innerHTML = d.tiers.map((t) => '<span>' + t[0] + '</span>').join('');
      paint(true);
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { tabs.forEach((x) => { x.setAttribute('aria-selected', x === t); x.tabIndex = x === t ? 0 : -1; }); load(t.dataset.k); });
      t.addEventListener('keydown', (e) => {
        const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!n) return;
        e.preventDefault(); const nx = tabs[(i + n + tabs.length) % tabs.length]; nx.click(); nx.focus();
      });
    });
    range.addEventListener('input', () => { idx = +range.value; paint(true); });
    load('stickers');
  }

  /* ---------- Proceso (línea que se dibuja) ---------- */
  function initProcess() {
    const col = $('.steps-col'); if (!col) return;
    const path = $('#curvePath'), draw = $('#curveDraw'), dot = $('#capDot'), svg = $('.curve', col);
    handlers.set(col, (p) => {
      if (draw) draw.style.strokeDashoffset = (1 - p).toFixed(4);
      if (!dot) return;
      const curved = svg && getComputedStyle(svg).display !== 'none';
      if (curved && path) {
        const L = path.getTotalLength(), pt = path.getPointAtLength(L * p), h = svg.getBoundingClientRect().height;
        dot.style.left = (pt.x * (svg.getBoundingClientRect().width / 80)) + 'px';
        dot.style.top = (pt.y / 1000 * h) + 'px';
      } else { dot.style.left = ''; dot.style.top = (p * col.getBoundingClientRect().height) + 'px'; }
    });
  }

  /* ---------- Galería y visor ---------- */
  function initGallery() {
    const tiles = $$('.tile'), dlg = $('#viewer'); if (!tiles.length || !dlg) return;
    const stage = $('#vStage'), cap = $('#vCap'); let cur = 0;
    function show(i) {
      cur = (i + tiles.length) % tiles.length;
      const t = tiles[cur], src = $('img', t) || $('.crop', t);
      stage.innerHTML = '';
      const c = src.cloneNode(true); c.removeAttribute('loading'); c.style.cssText = '';
      stage.appendChild(c);
      cap.textContent = src.getAttribute('alt') || src.getAttribute('aria-label') || '';
      stage.classList.remove('pop'); void stage.offsetWidth; if (!RM) stage.classList.add('pop');
    }
    const open = (i) => {
      show(i);
      if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    };
    const close = () => { if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); };
    tiles.forEach((t, i) => t.addEventListener('click', () => open(i)));
    $('#vClose').addEventListener('click', close);
    $('#vPrev').addEventListener('click', () => show(cur - 1));
    $('#vNext').addEventListener('click', () => show(cur + 1));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    $('.v-cta', dlg).addEventListener('click', close);
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
    let sx = 0;
    dlg.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
  }

  /* ---------- Videos: reproductor grande + lista ---------- */
  function initVideos() {
    const main = $('#vidMain'), stage = $('#vidStage'), list = $('#vidList'), now = $('#vidNow');
    if (!main || !stage || !list) return;
    const items = $$('.vid-it', list);
    let selfPause = false, wantPlay = !RM; // con movimiento reducido no se reproduce solo
    const setBg = (p) => stage.style.setProperty('--vbg', 'url("' + p + '")');
    setBg(main.getAttribute('poster'));
    function play() {
      const pr = main.play();
      if (pr && pr.catch) pr.catch(() => { if (!main.muted) { main.muted = true; main.play().catch(() => {}); } });
    }
    function select(btn) {
      const slug = btn.dataset.v, poster = 'assets/video/' + slug + '.jpg';
      items.forEach((b) => { const on = b === btn; b.classList.toggle('is-on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      stage.dataset.o = btn.dataset.o;
      setBg(poster);
      main.poster = poster;
      main.src = 'assets/video/' + slug + '.mp4';
      main.setAttribute('aria-label', btn.dataset.t);
      if (now) now.textContent = btn.dataset.t;
      const r = stage.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight) stage.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
      wantPlay = true; main.muted = false; play();
    }
    items.forEach((b) => b.addEventListener('click', () => select(b)));
    main.addEventListener('play', () => { wantPlay = true; });
    main.addEventListener('pause', () => { if (selfPause) { selfPause = false; return; } wantPlay = false; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { if (wantPlay && main.paused) play(); }
        else if (!main.paused) { selfPause = true; main.pause(); }
      }), { threshold: 0.5 }).observe(stage);
    }
  }

  /* ---------- Tarjetas con inclinación y brillo ---------- */
  function initTilt() {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch' || RM) return;
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(1) + 'deg');
        el.style.setProperty('--rx', ((0.5 - y) * 16).toFixed(1) + 'deg');
        el.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); el.style.setProperty('--my', (y * 100).toFixed(0) + '%');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    });
    $$('.glow').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- FAQ animado ---------- */
  function initFaq() {
    $$('.faq details').forEach((d) => {
      $('summary', d).addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open && d.classList.contains('is-open')) {
          d.classList.remove('is-open');
          setTimeout(() => { if (!d.classList.contains('is-open')) d.removeAttribute('open'); }, 430);
        } else {
          d.setAttribute('open', '');
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
        }
      });
    });
  }

  /* ---------- Contacto: horario y formulario ---------- */
  function initContact() {
    const badge = $('#openBadge');
    const update = () => {
      if (!badge) return;
      let open = false;
      try {
        const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Monterrey', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
        const g = (t) => parts.find((p) => p.type === t).value;
        const day = g('weekday'), mins = (+g('hour')) * 60 + (+g('minute'));
        if (['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(day)) open = mins >= 600 && mins < 1080;
        else if (day === 'Sat') open = mins >= 600 && mins < 900;
      } catch (e) { badge.hidden = true; return; }
      badge.classList.toggle('closed', !open);
      $('span', badge).textContent = open ? 'Abierto ahora' : 'Cerrado ahora';
    };
    update(); setInterval(update, 60000);

    const form = $('#contactForm'); if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!WHATSAPP) return;
      const f = new FormData(form), prods = f.getAll('prod');
      let msg = 'Hola FiestaMania, soy ' + f.get('nombre') + '. Quiero cotizar para: ' + f.get('evento') + '.';
      if (prods.length) msg += ' Productos: ' + prods.join(', ') + '.';
      if (f.get('cantidad')) msg += ' Cantidad aproximada: ' + f.get('cantidad') + '.';
      if (f.get('fecha')) msg += ' Fecha del evento: ' + f.get('fecha') + '.';
      if (String(f.get('mensaje')).trim()) msg += ' Mensaje: ' + String(f.get('mensaje')).trim();
      const ok = $('#formOk'); ok.hidden = false;
      setTimeout(() => {
        const w = window.open(waURL(msg), '_blank', 'noopener');
        if (!w) window.location.href = waURL(msg);
      }, 700);
    });
  }

  /* ---------- Flotante WhatsApp ---------- */
  function initFloat() {
    const tip = $('#waTip'), x = $('#waTipX'); if (!tip || !WHATSAPP) return;
    let dismissed = false;
    x.addEventListener('click', () => { dismissed = true; tip.hidden = true; });
    setTimeout(() => { if (!dismissed) { tip.hidden = false; setTimeout(() => { tip.hidden = true; }, 9000); } }, 6000);
  }

  /* ---------- Cursor personalizado ---------- */
  function initCursor() {
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches || RM) return;
    const c = $('#cursor'), lbl = $('#cursorLbl'); if (!c) return;
    let tx = -100, ty = -100, x = -100, y = -100;
    document.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; c.classList.add('on'); });
    document.addEventListener('pointerleave', () => c.classList.remove('on'));
    (function loop() { x += (tx - x) * 0.2; y += (ty - y) * 0.2; c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; requestAnimationFrame(loop); })();
    $$('[data-cursor]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        let t = el.dataset.cursor;
        if (el.classList.contains('cat-view') && $('#catalogo').classList.contains('pin')) t = 'Scroll';
        lbl.textContent = t; c.classList.add('big');
      });
      el.addEventListener('mouseleave', () => c.classList.remove('big'));
    });
  }

  /* ---------- Cierre: texto que respira ---------- */
  function initClose() {
    const sec = $('.close'), g = $('.giant'); if (!sec || !g) return;
    handlers.set(sec, (p) => { g.style.setProperty('--wd', (75 + 45 * Math.sin(p * Math.PI)).toFixed(1)); });
  }

  /* ---------- Bucle principal de scroll ---------- */
  let ticking = false;
  function frame() {
    ticking = false;
    scrubUpdate();
    headerUpdate();
    revealGeo();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  /* ---------- Arranque ---------- */
  function boot() {
    initWhatsApp();
    initLoader();
    initHero();
    initConfetti();
    initBurst();
    initMenu();
    initMani();
    initCatalog();
    initExpand();
    initLab();
    initOcasiones();
    initCalc();
    initProcess();
    initGallery();
    initVideos();
    initTilt();
    initFaq();
    initContact();
    initFloat();
    initCursor();
    initClose();
    initReveal();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', () => { onScroll(); setTimeout(revealGeo, 300); });
    frame();
    // Respaldo: tras el cargador, vuelve a medir y revela lo visible
    document.addEventListener('fm:ready', () => { frame(); setTimeout(frame, 800); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
