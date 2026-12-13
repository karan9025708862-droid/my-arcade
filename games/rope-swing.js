(function () {
  const A = Arcade;
  let anchors, P, cam, startX, want, parts, t = 0;
  const sc = () => Math.max(0.65, Math.min(1.15, A.H / 720));
  const G = () => 1500 * sc();
  const reach = () => 270 * sc();
  const lava = () => A.H * 0.9;

  function mk() {
    const last = anchors[anchors.length - 1];
    anchors.push({ x: last.x + A.rand(170, 240) * sc(), y: A.H * 0.18 + A.rand(-12, 40) * sc() });
  }
  function place() {
    const a = anchors[P.a];
    P.x = a.x + Math.sin(P.th) * P.L; P.y = a.y + Math.cos(P.th) * P.L;
  }
  function target() {                                   // furthest anchor ahead that is in reach
    let best = -1;
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      if (a.y > P.y - 40 || a.x < P.x - 40) continue;
      if (Math.hypot(a.x - P.x, a.y - P.y) <= reach() && (best < 0 || a.x > anchors[best].x)) best = i;
    }
    return best;
  }
  function grab(i) {
    const a = anchors[i], dx = P.x - a.x, dy = P.y - a.y;
    P.a = i; P.L = Math.max(100 * sc(), Math.hypot(dx, dy)); P.th = Math.atan2(dx, dy);
    P.om = A.clamp((P.vx * Math.cos(P.th) - P.vy * Math.sin(P.th)) / P.L, -7, 7);
    P.mode = 'swing'; want = 0; A.beep(520, 0.1, 'triangle'); A.burst(parts, a.x, a.y, '#ffe66b', 10, 140);
  }
  function tap() {
    if (P.mode === 'swing') {
      P.vx = P.om * P.L * Math.cos(P.th); P.vy = -P.om * P.L * Math.sin(P.th);
      P.mode = 'fly'; want = 0; A.beep(400, 0.1, 'triangle');
    } else want = 0.4;
  }

  A.run({
    id: 'rope-swing', tiers: [8, 25],
    reset() {
      anchors = [{ x: A.W * 0.3, y: A.H * 0.2 }]; while (anchors.length < 8) mk();
      P = { mode: 'swing', a: 0, th: -0.9, om: 0, L: 190 * sc(), x: 0, y: 0, vx: 0, vy: 0 };
      place(); startX = P.x; cam = anchors[0].x - A.W * 0.3; want = 0; parts = []; t = 0;
    },
    update(dt) {
      t += dt;
      if (P.mode === 'swing') {
        P.om += -(G() / P.L) * Math.sin(P.th) * dt; P.th += P.om * dt; place();
        if (P.y > lava()) A.over();
      } else {
        P.vy += G() * dt; P.x += P.vx * dt; P.y += P.vy * dt;
        if (want > 0) { want -= dt; const i = target(); if (i >= 0) grab(i); }
        if (P.y > lava()) { A.burst(parts, P.x, lava(), '#ff7b3b', 24); A.over(); }
      }
      A.set(Math.max(A.score, Math.floor((P.x - startX) / 100)));
      while (anchors[anchors.length - 1].x < cam + A.W * 1.8) mk();
      cam += ((P.x - A.W * 0.3) - cam) * Math.min(1, dt * 5);
      A.stepParts(parts, dt);
    },
    idle(dt) { A.stepParts(parts, dt); },
    pointer() { tap(); },
    key(c) { if (c === 'Space' || c === 'ArrowUp' || c === 'Enter') tap(); },
    draw(c, W, H) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d2b64'); g.addColorStop(1, '#f8a76b');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(20,10,50,.35)';                       // parallax hills
      for (let k = 0; k < 2; k++) {
        c.beginPath(); c.moveTo(0, H);
        for (let x = 0; x <= W; x += 20) c.lineTo(x, H * (0.78 - k * 0.06) - Math.abs(Math.sin((x + cam * (0.15 + k * 0.1)) / (90 + k * 60))) * (50 + k * 30));
        c.lineTo(W, H); c.fill();
      }
      const ti = P.mode === 'fly' ? target() : -1;
      anchors.forEach((a, i) => {
        const x = a.x - cam; if (x < -40 || x > W + 40) return;
        c.fillStyle = '#ffe66b'; c.beginPath(); c.arc(x, a.y, 8, 0, 6.283); c.fill();
        if (i === ti) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath(); c.arc(x, a.y, 15 + Math.sin(t * 10) * 3, 0, 6.283); c.stroke(); }
      });
      const px = P.x - cam;
      if (P.mode === 'swing') {
        const a = anchors[P.a]; c.strokeStyle = '#fff'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(a.x - cam, a.y); c.lineTo(px, P.y); c.stroke();
      }
      c.shadowColor = '#fff'; c.shadowBlur = 14; c.fillStyle = '#fff'; c.beginPath(); c.arc(px, P.y, 13, 0, 6.283); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#1b1230'; c.beginPath(); c.arc(px - 4, P.y - 2, 2.4, 0, 6.283); c.arc(px + 4, P.y - 2, 2.4, 0, 6.283); c.fill();
      c.fillStyle = '#ff5a2b'; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) c.lineTo(x, lava() + Math.sin(x / 30 + t * 3) * 5);
      c.lineTo(W, H); c.fill();
      A.drawParts(c, parts.map(p => ({ ...p, x: p.x - cam })));
      if (A.state === 'play' && P.mode === 'swing' && A.score < 2) A.text(c, 'Tap to let go · tap again in the air to grab', W / 2, H * 0.5, 15, 'rgba(255,255,255,.85)', 'center', 700);
    }
  });
})();
