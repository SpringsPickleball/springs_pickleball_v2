// Seasonal holiday theme: light snowfall, string lights under the header,
// and a snow cap on the Book Now button. Loaded by main.js only from
// Dec 1 through Jan 1, so it turns itself off with no cleanup needed.
// Preview any time with ?holiday=on, or hide it with ?holiday=off.
// To remove it for good, delete this file and the loader at the end of main.js.
(() => {
  if (document.documentElement.classList.contains('holiday')) return;
  document.documentElement.classList.add('holiday');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- String lights: one repeating SVG tile per bulb group so the two
  // groups can twinkle out of step with each other.
  const WIRE = '<path d="M0 3 Q20 13 40 3 T80 3 T120 3 T160 3" fill="none" stroke="#2b3a42" stroke-width="1.4"/>';
  const bulb = (x, color) =>
    `<circle cx="${x}" cy="13" r="8" fill="${color}" opacity="0.28"/>` +
    `<rect x="${x - 2}" y="6" width="4" height="4" rx="1" fill="#2b3a42"/>` +
    `<ellipse cx="${x}" cy="14" rx="3.6" ry="5" fill="${color}"/>` +
    `<ellipse cx="${x - 1.2}" cy="12.4" rx="1" ry="1.8" fill="#fff" opacity="0.7"/>`;
  const tile = inner =>
    'url("data:image/svg+xml,' +
    encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="24" viewBox="0 0 160 24">${inner}</svg>`) +
    '")';
  const lightsA = tile(WIRE + bulb(20, '#e23b3b') + bulb(100, '#f5b82e'));
  const lightsB = tile(bulb(60, '#c7df23') + bulb(140, '#2f8fe6'));

  const cap =
    'url("data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="14" viewBox="0 0 120 14" preserveAspectRatio="none">' +
      '<path d="M4 8 C4 2 14 0 26 1 C40 -1 52 2 62 1 C76 -1 92 0 104 1 C114 1 118 4 116 8 C114 11 110 9 106 8 C102 7 100 12 95 11 C91 10 90 7 84 7 C76 7 76 10 70 10 C64 10 62 7 54 7 C46 7 46 13 40 12 C35 11 36 7 30 7 C22 7 20 10 14 10 C8 10 4 11 4 8 Z" fill="#fff"/>' +
      '</svg>'
    ) +
    '")';

  const css = `
    html.holiday .site-header::after,
    html.holiday .site-header::before {
      content: "";
      position: absolute;
      left: 0; right: 0; top: 100%;
      height: 21px;
      background-repeat: repeat-x;
      background-position: center top;
      background-size: 140px 21px;
      pointer-events: none;
      z-index: -1;
    }
    html.holiday .site-header::before { background-image: ${lightsA}; animation: holidayTwinkle 2.6s ease-in-out infinite; }
    html.holiday .site-header::after  { background-image: ${lightsB}; animation: holidayTwinkle 2.6s ease-in-out -1.3s infinite; }
    @keyframes holidayTwinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }

    html.holiday .nav-cta { position: relative; }
    html.holiday .nav-cta::before {
      content: "";
      position: absolute;
      left: 6%; right: 6%; top: -5px;
      height: 13px;
      background: ${cap} center top / 100% 100% no-repeat;
      filter: drop-shadow(0 1px 1px rgba(11, 84, 162, 0.35));
      pointer-events: none;
    }

    .holiday-snow {
      position: fixed;
      inset: 0;
      width: 100%; height: 100%;
      pointer-events: none;
      z-index: 90;
    }
    @media (max-width: 1180px) {
      html.holiday .nav-cta::before { display: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      html.holiday .site-header::before,
      html.holiday .site-header::after { animation: none; }
    }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // --- Snowfall: a few dozen small flakes on one canvas. Skipped entirely
  // for visitors who ask for reduced motion, and paused when the tab is hidden.
  if (reduceMotion) return;

  const start = () => {
    const canvas = document.createElement('canvas');
    canvas.className = 'holiday-snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0, h = 0, flakes = [], raf = 0, last = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const makeFlake = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -8,
      r: 1.2 + Math.random() * 2.2,
      vy: 18 + Math.random() * 34,       // px per second
      sway: 8 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.55 + Math.random() * 0.4,
    });

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(14, Math.min(46, Math.round(w / 30)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    };

    const frame = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.phase += dt * 0.9;
        const x = f.x + Math.sin(f.phase) * f.sway;
        if (f.y > h + 8) Object.assign(f, makeFlake(false));
        // Pale icy blue reads as snow on dark sections and stays visible on white ones.
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = '#cfe0f5';
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };

    const play = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const pause = () => { cancelAnimationFrame(raf); raf = 0; };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
    play();
  };

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
