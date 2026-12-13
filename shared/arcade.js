/* Shared mini-game engine: screens, score, sound, music, pause, difficulty. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const A = window.Arcade = { score: 0, W: 0, H: 0, ctx: null, mult: 1, state: 'menu', best: 0, diff: 'normal' };
  const MULT = { easy: 0.8, normal: 1, hard: 1.3 };
  let cfg, cv, ctx, muted = false, musicOn = true, last = 0, countTimer, actx, mStep = 0, mNext = 0, toastT;

  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  /* ---------- helpers for games ---------- */
  A.rand = (a, b) => a + Math.random() * (b - a);
  A.pick = arr => arr[Math.floor(Math.random() * arr.length)];
  A.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  A.rr = (c, x, y, w, h, r) => {            // rounded-rect path
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };
  A.burst = (arr, x, y, col, n = 14, sp = 220) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = A.rand(0.3, 1) * sp;
      arr.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col });
    }
  };
  A.stepParts = (arr, dt) => {
    for (const p of arr) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; p.life -= dt * 1.8; }
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i].life <= 0) arr.splice(i, 1);
  };
  A.drawParts = (c, arr) => {
    for (const p of arr) { c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.col; c.fillRect(p.x - 3, p.y - 3, 6, 6); }
    c.globalAlpha = 1;
  };
  A.toast = txt => {
    const t = $('toast'); if (!t) return;
    t.textContent = txt; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 900);
  };
  A.text = (c, txt, x, y, size, col = '#fff', align = 'center', weight = 800) => {
    c.font = weight + ' ' + size + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
    c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(txt, x, y);
  };

  /* ---------- sound ---------- */
  function audio() {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  A.beep = (f, d = 0.1, type = 'sine', vol = 0.12) => {
    if (muted) return;
    try {
      const a = audio(), o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d);
    } catch (e) {}
  };
  const MEL = [262, 330, 392, 330, 294, 349, 440, 349, 262, 330, 392, 523, 392, 330, 294, 330];
  setInterval(() => {
    if (!musicOn || A.state !== 'play' || !actx) return;
    const a = actx;
    if (mNext < a.currentTime) mNext = a.currentTime + 0.05;
    while (mNext < a.currentTime + 0.3) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle'; o.frequency.value = MEL[mStep % MEL.length] / 2;
      g.gain.setValueAtTime(0.0001, mNext);
      g.gain.exponentialRampToValueAtTime(0.035, mNext + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, mNext + 0.24);
      o.connect(g); g.connect(a.destination); o.start(mNext); o.stop(mNext + 0.26);
      mStep++; mNext += 0.26;
    }
  }, 100);

  /* ---------- score ---------- */
  const hud = () => { $('score').textContent = A.score; $('best').textContent = A.best; };
  A.set = n => { A.score = n; hud(); };
  A.add = n => A.set(A.score + n);

  A.over = () => {
    if (A.state !== 'play') return;
    A.state = 'over';
    A.beep(160, 0.5, 'sawtooth', 0.12);
    let isNew = false;
    if (A.score > A.best) { A.best = A.score; isNew = true; put('best_' + cfg.id, A.best); }
    const t = cfg.tiers || [10, 25];
    $('finalScore').textContent = A.score;
    $('scoreMsg').textContent = A.score >= t[1] ? 'Amazing!' : A.score >= t[0] ? 'Great job!' : 'Nice try!';
    $('newBest').textContent = isNew && A.score > 0 ? '🏆 New best score!' : 'Best: ' + A.best;
    hud();
    setTimeout(() => { if (A.state === 'over') show('overScreen'); }, 650);
  };

  /* ---------- screens ---------- */
  const show = id => $(id).classList.remove('hidden');
  const hide = id => $(id).classList.add('hidden');

  function startGame() {
    hide('startScreen'); hide('overScreen'); hide('pauseScreen');
    try { audio(); } catch (e) {}
    window.scrollTo({ top: 0 });
    A.mult = MULT[A.diff];
    A.set(0); cfg.reset();
    A.state = 'countdown';
    let n = 3; const el = $('count');
    clearTimeout(countTimer);
    const tick = () => {
      if (A.state !== 'countdown') return;
      el.classList.remove('go'); void el.offsetWidth;
      if (n > 0) { el.textContent = n; el.classList.add('go'); A.beep(500, 0.12, 'triangle'); n--; countTimer = setTimeout(tick, 650); }
      else { el.textContent = 'GO!'; el.classList.add('go'); A.beep(880, 0.2, 'triangle'); A.state = 'play'; }
    };
    tick();
  }
  const pause = () => { if (A.state === 'play') { A.state = 'paused'; show('pauseScreen'); } };
  const resume = () => { if (A.state === 'paused') { hide('pauseScreen'); A.state = 'play'; } };
  function toMenu() {
    clearTimeout(countTimer); hide('pauseScreen'); hide('overScreen');
    A.mult = MULT[A.diff]; A.set(0); cfg.reset(); A.state = 'menu'; show('startScreen');
  }
  const muteIcon = () => { $('muteBtn').textContent = muted ? '🔇' : '🔊'; $('musicBtn').style.opacity = musicOn ? 1 : 0.4; };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
    A.W = r.width || innerWidth; A.H = r.height || innerHeight;
    cv.width = A.W * dpr; cv.height = A.H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loop(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (A.state === 'play') cfg.update(dt);
    else if (cfg.idle) cfg.idle(dt);
    cfg.draw(ctx, A.W, A.H);
    const sh = $('scrollHint');
    if (sh) sh.style.opacity = (A.state === 'menu' || A.state === 'over') ? '' : 0;
    requestAnimationFrame(loop);
  }

  /* ---------- start ---------- */
  A.run = c => {
    cfg = c; cv = $('c'); ctx = cv.getContext('2d'); A.ctx = ctx;
    A.best = +get('best_' + c.id) || 0;
    muted = get('arcade_muted') === '1'; musicOn = get('arcade_music') !== '0';
    resize();
    addEventListener('resize', () => { resize(); if (cfg.resize) cfg.resize(); });

    cv.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (A.state !== 'play' || !cfg.pointer) return;
      const r = cv.getBoundingClientRect(); cfg.pointer(e.clientX - r.left, e.clientY - r.top);
    });
    const PREVENT = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    addEventListener('keydown', e => {
      if (window.scrollY > A.H / 2) return;
      if (e.code === 'KeyP' || e.code === 'Escape') { A.state === 'play' ? pause() : resume(); return; }
      if (e.code === 'KeyM') { $('muteBtn').click(); return; }
      if (A.state === 'menu' || A.state === 'over') {
        if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!$('startScreen').classList.contains('hidden') || !$('overScreen').classList.contains('hidden')) startGame(); }
        return;
      }
      if (A.state === 'paused' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); resume(); return; }
      if (A.state === 'play') { if (PREVENT.includes(e.code)) e.preventDefault(); if (cfg.key) cfg.key(e.code); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

    $('startBtn').onclick = startGame; $('restartBtn').onclick = startGame;
    $('resumeBtn').onclick = resume; $('quitBtn').onclick = toMenu; $('menuBtn').onclick = toMenu;
    $('pauseBtn').onclick = () => A.state === 'play' ? pause() : resume();
    $('muteBtn').onclick = () => { muted = !muted; muteIcon(); put('arcade_muted', muted ? '1' : '0'); };
    $('musicBtn').onclick = () => { musicOn = !musicOn; muteIcon(); put('arcade_music', musicOn ? '1' : '0'); try { audio(); } catch (e) {} };
    document.querySelectorAll('#diff button').forEach(b => b.onclick = () => {
      document.querySelectorAll('#diff button').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); A.diff = b.dataset.d; A.mult = MULT[A.diff];
    });
    muteIcon(); A.mult = MULT[A.diff]; cfg.reset(); hud();
    requestAnimationFrame(loop);
  };
})();
