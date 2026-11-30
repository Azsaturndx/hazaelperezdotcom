/* Cartas para Aurora: cielo de amanecer, sobres 3D y apertura antes de leer.
   Progressive enhancement only: without this file every envelope is still a plain link. */
(function () {
  'use strict';
  const section = document.getElementById('cartas');
  if (!section) return;
  const root = document.documentElement;
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = () => reducedQuery.matches;
  let inView = false;

  /* ---------- Reveal and a first, gentle "peek" inside the main envelope ---------- */
  const hero = section.querySelector('.envelope-hero');
  let peeked = false;
  function peek() {
    if (peeked || !hero || reduced()) return;
    peeked = true;
    window.setTimeout(() => {
      hero.classList.add('is-peeking');
      window.setTimeout(() => hero.classList.remove('is-peeking'), 2600);
    }, 1900);
  }
  if ('IntersectionObserver' in window) {
    if (!reduced()) section.classList.add('js-reveal');
    const revealer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      section.classList.add('is-visible');
      peek();
      revealer.disconnect();
    }, { threshold: 0.12 });
    revealer.observe(section);
    new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].isIntersecting;
      sky.sync();
    }, { rootMargin: '120px 0px' }).observe(section);
  } else {
    inView = true;
  }

  /* ---------- Dawn sky: twinkling stars, rising light motes and a few tiny hearts ---------- */
  const sky = (function () {
    const canvas = section.querySelector('.dawn-sky');
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    const noop = { sync() {} };
    if (!ctx) return noop;
    const colors = ['255,226,236', '247,182,204', '255,198,165', '200,180,244', '242,210,155'];
    const sprites = colors.map(rgb => {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 64;
      const g = sprite.getContext('2d');
      const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, `rgba(${rgb},1)`);
      gradient.addColorStop(0.16, `rgba(${rgb},.85)`);
      gradient.addColorStop(0.42, `rgba(${rgb},.16)`);
      gradient.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gradient; g.fillRect(0, 0, 64, 64);
      return sprite;
    });
    let width = 0, height = 0, particles = [], frame = 0, last = 0, clock = 0;
    let comet = null, nextComet = 6;
    const pointer = { x: -9999, y: -9999 };

    function particle(fresh) {
      const roll = Math.random();
      const kind = roll < 0.05 ? 'heart' : roll < 0.5 ? 'star' : 'mote';
      return {
        kind,
        x: Math.random() * width,
        y: fresh ? Math.random() * height : height + 20,
        size: kind === 'star' ? 0.5 + Math.random() * 1.3 : kind === 'heart' ? 3.5 + Math.random() * 3.5 : 1.2 + Math.random() * 3,
        rise: kind === 'star' ? 0 : 7 + Math.random() * 15,
        sway: 6 + Math.random() * 20,
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.5 + Math.random() * 1.6,
        color: kind === 'star' ? (Math.random() < 0.25 ? 4 : 0) : Math.floor(Math.random() * colors.length),
        ox: 0, oy: 0
      };
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = section.clientWidth; height = section.clientHeight;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const density = fineQuery.matches ? 9000 : 15000;
      const count = Math.round(Math.min(150, Math.max(36, (width * height) / density)));
      particles = Array.from({ length: count }, () => particle(true));
      if (!frame) draw(0);
    }
    function heart(x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.35);
      ctx.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.1, x - s * 0.5, y + s * 0.25);
      ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.75, x, y + s);
      ctx.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.25);
      ctx.bezierCurveTo(x + s * 0.5, y - s * 0.1, x, y, x, y + s * 0.35);
      ctx.fill();
    }
    function draw(dt) {
      clock += dt;
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (dt) {
          p.y -= p.rise * dt;
          if (p.y < -30) Object.assign(p, particle(false));
          const dx = p.x - pointer.x, dy = p.y - pointer.y, distance = Math.hypot(dx, dy);
          const push = distance < 130 ? (130 - distance) / 130 : 0;
          p.ox += ((push ? dx / distance * push * 26 : 0) - p.ox) * Math.min(1, dt * 3);
          p.oy += ((push ? dy / distance * push * 26 : 0) - p.oy) * Math.min(1, dt * 3);
        }
        const x = p.x + Math.sin(clock * 0.35 + p.phase) * (p.kind === 'star' ? 0 : p.sway) + p.ox;
        const y = p.y + p.oy;
        const glow = 0.5 + 0.5 * Math.sin(clock * p.twinkle + p.phase);
        // Particles fade in as they climb from the horizon.
        const horizon = p.kind === 'star' ? 1 : Math.min(1, (height - p.y) / 160);
        if (p.kind === 'heart') {
          ctx.globalAlpha = 0.22 * horizon;
          ctx.drawImage(sprites[1], x - p.size * 3, y - p.size * 2.5, p.size * 6, p.size * 6);
          ctx.globalAlpha = (0.45 + glow * 0.3) * horizon;
          ctx.fillStyle = 'rgb(255,190,212)';
          heart(x, y - p.size * 0.5, p.size);
        } else {
          const scale = p.kind === 'star' ? 7 : 9;
          ctx.globalAlpha = (p.kind === 'star' ? 0.25 + glow * 0.75 : 0.35 + glow * 0.4) * horizon;
          const s = p.size * scale;
          ctx.drawImage(sprites[p.color], x - s / 2, y - s / 2, s, s);
          if (p.kind === 'star' && p.size > 1.35 && glow > 0.7) {
            ctx.globalAlpha = (glow - 0.7) * 2;
            ctx.fillStyle = 'rgb(255,240,245)';
            ctx.fillRect(x - p.size * 4, y - 0.4, p.size * 8, 0.8);
            ctx.fillRect(x - 0.4, y - p.size * 4, 0.8, p.size * 8);
          }
        }
      }
      // A shooting star now and then: a small wish for her.
      if (dt) {
        nextComet -= dt;
        if (!comet && nextComet <= 0) {
          comet = { x: width * (0.1 + Math.random() * 0.5), y: height * (0.05 + Math.random() * 0.25), life: 0 };
          nextComet = 9 + Math.random() * 10;
        }
        if (comet) {
          comet.life += dt;
          const t = comet.life / 1.1, cx = comet.x + t * 320, cy = comet.y + t * 120;
          const tail = ctx.createLinearGradient(cx - 120, cy - 45, cx, cy);
          tail.addColorStop(0, 'rgba(255,219,230,0)'); tail.addColorStop(1, 'rgba(255,240,245,.9)');
          ctx.globalAlpha = Math.sin(Math.min(1, t) * Math.PI);
          ctx.strokeStyle = tail; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(cx - 120, cy - 45); ctx.lineTo(cx, cy); ctx.stroke();
          if (t >= 1) comet = null;
        }
      }
      ctx.globalAlpha = 1;
    }
    function loop(now) {
      frame = requestAnimationFrame(loop);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(dt);
    }
    function sync() {
      const run = inView && !document.hidden && !reduced();
      if (run && !frame) { last = 0; frame = requestAnimationFrame(loop); }
      if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
    }
    section.addEventListener('pointermove', event => {
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left; pointer.y = event.clientY - box.top;
    }, { passive: true });
    section.addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });
    document.addEventListener('visibilitychange', sync);
    if ('ResizeObserver' in window) {
      let pending = 0;
      new ResizeObserver(() => {
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(() => {
          if (Math.abs(section.clientWidth - width) > 1 || Math.abs(section.clientHeight - height) > 40) resize();
        });
      }).observe(section);
    }
    resize();
    return { sync };
  })();
  sky.sync();
  if (reducedQuery.addEventListener) reducedQuery.addEventListener('change', () => sky.sync());

  /* ---------- Envelope tilt following the pointer (mouse and trackpad only) ---------- */
  let tiltLink = null, tiltEvent = null, tiltFrame = 0;
  function resetTilt(link) {
    const tilt = link && link.querySelector('.env-tilt');
    if (!tilt) return;
    link.classList.remove('is-tilting');
    ['--rx', '--ry', '--gx', '--gy'].forEach(name => tilt.style.removeProperty(name));
  }
  function applyTilt() {
    tiltFrame = 0;
    const tilt = tiltLink && tiltLink.querySelector('.env-tilt');
    if (!tilt || !tiltEvent) return;
    const box = tilt.getBoundingClientRect();
    const x = Math.min(1.2, Math.max(-0.2, (tiltEvent.clientX - box.left) / box.width));
    const y = Math.min(1.2, Math.max(-0.2, (tiltEvent.clientY - box.top) / box.height));
    tilt.style.setProperty('--ry', `${((x - 0.5) * 18).toFixed(2)}deg`);
    tilt.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(2)}deg`);
    tilt.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
    tilt.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    tiltLink.classList.add('is-tilting');
  }
  section.addEventListener('pointermove', event => {
    if (!fineQuery.matches || reduced()) return;
    const link = event.target.closest ? event.target.closest('[data-envelope]') : null;
    if (link !== tiltLink) { resetTilt(tiltLink); tiltLink = link; }
    if (!link) return;
    tiltEvent = event;
    if (!tiltFrame) tiltFrame = requestAnimationFrame(applyTilt);
  }, { passive: true });
  section.addEventListener('pointerleave', () => { resetTilt(tiltLink); tiltLink = null; });

  /* ---------- Open the envelope, then read the letter ---------- */
  const veil = document.createElement('div');
  veil.className = 'letters-veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.append(veil);
  let leaving = false;
  section.addEventListener('click', event => {
    const link = event.target.closest ? event.target.closest('a[data-envelope]') : null;
    if (!link || link.dataset.envelope === 'sealed' || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reduced()) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    resetTilt(link);
    link.classList.add('is-opening');
    root.classList.add('letters-leaving');
    window.setTimeout(() => { window.location.href = link.href; }, 1150);
  });
  // Coming back with the browser's Back button restores a closed envelope.
  window.addEventListener('pageshow', () => {
    leaving = false;
    root.classList.remove('letters-leaving');
    section.querySelectorAll('.is-opening').forEach(link => link.classList.remove('is-opening'));
  });

  /* ---------- Days until the first-month letter (calendar days in Aurora's time zone) ---------- */
  const when = document.getElementById('first-month-when');
  const time = window.AuroraTime, config = window.AuroraConfig;
  if (when && time && config) {
    const update = () => {
      try {
        const target = time.addMonths(time.birthParts(config), 1);
        const today = time.partsAt(Date.now(), config.timeZone);
        const days = Math.round((Date.UTC(target.year, target.month - 1, target.day) - Date.UTC(today.year, today.month - 1, today.day)) / 86400000);
        when.textContent = days > 1 ? `Faltan ${days} días` : days === 1 ? 'Falta un día' : days === 0 ? 'Es hoy' : 'Muy pronto';
      } catch (_) { /* Keep the static text. */ }
    };
    update();
    window.setInterval(update, 60000);
  }
})();
