(function () {
  const A = Arcade;
  let planets, P, camY, maxIdx, stars, trail, parts, t = 0;
  const orbitR = p => p.r + 38, capR = p => orbitR(p) + 42;
  const sy = y => y - camY;

  function mk() {
    const prev = planets[planets.length - 1];
    planets.push({
      x: A.clamp(prev.x + A.rand(-170, 170), 70, A.W - 70), y: prev.y - A.rand(190, 250),
      r: A.rand(22, 32), hue: Math.floor(A.rand(0, 360))
    });
  }
  const pos = () => {
    const p = planets[P.pi];
    P.x = p.x + Math.cos(P.ang) * P.R; P.y = p.y + Math.sin(P.ang) * P.R;
  };
  function launch() {
    if (P.mode !== 'orbit') return;
    const sp = 420 * (0.9 + 0.1 * A.mult);
    P.vx = -Math.sin(P.ang) * P.dir * sp; P.vy = Math.cos(P.ang) * P.dir * sp;
    P.mode = 'fly'; P.from = P.pi; P.flyT = 0; A.beep(420, 0.12, 'triangle');
  }

  A.run({
    id: 'orbit-jump', tiers: [5, 15],
    reset() {
      planets = [{ x: A.W / 2, y: 0, r: 28, hue: 200 }]; while (planets.length < 6) mk();
      P = { mode: 'orbit', pi: 0, ang: Math.PI, dir: 1, R: planets[0].r + 38, x: 0, y: 0, vx: 0, vy: 0, from: -1, flyT: 0 };
      pos(); maxIdx = 0; trail = []; parts = []; t = 0;
      camY = P.y - A.H * 0.62;
      stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + 0.4 }));
    },
    update(dt) {
      t += dt;
      if (P.mode === 'orbit') {
        const p = planets[P.pi], target = orbitR(p);
        P.R += (target - P.R) * Math.min(1, dt * 8);
        P.ang += P.dir * ((210 + Math.min(A.score * 3, 120)) * A.mult / P.R) * dt;
        pos();
      } else {
        P.x += P.vx * dt; P.y += P.vy * dt; P.flyT += dt;
        for (let j = 0; j < planets.length; j++) {
          if (j === P.from && P.flyT < 0.9) continue;
          const p = planets[j];
          if (Math.hypot(P.x - p.x, P.y - p.y) < capR(p)) {
            const rx = P.x - p.x, ry = P.y - p.y;
            P.dir = (rx * P.vy - ry * P.vx) >= 0 ? 1 : -1;
            P.pi = j; P.ang = Math.atan2(ry, rx); P.R = Math.hypot(rx, ry); P.mode = 'orbit';
            if (j > maxIdx) { A.add(j - maxIdx); maxIdx = j; A.beep(660 + (A.score % 8) * 50, 0.15, 'triangle'); A.burst(parts, p.x, p.y, 'hsl(' + p.hue + ',80%,65%)', 16, 200); }
            break;
          }
        }
        if (P.x < -60 || P.x > A.W + 60 || sy(P.y) > A.H + 60 || sy(P.y) < -A.H * 0.6 || P.flyT > 3.5) { A.burst(parts, P.x, P.y, '#fff', 20); return A.over(); }
      }
      while (planets.length < maxIdx + 6) mk();
      trail.push({ x: P.x, y: P.y }); if (trail.length > 18) trail.shift();
      camY += ((P.y - A.H * 0.62) - camY) * Math.min(1, dt * 4);
      A.stepParts(parts, dt);
    },
    idle(dt) { A.stepParts(parts, dt); },
    pointer() { launch(); },
    key(c) { if (c === 'Space' || c === 'ArrowUp' || c === 'Enter') launch(); },
    draw(c, W, H) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0a24'); g.addColorStop(1, '#1b1050');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = '#fff';
      for (const s of stars) { c.globalAlpha = 0.3 + s.s * 0.2; const y = ((s.y * H - camY * 0.15) % H + H) % H; c.fillRect(s.x * W, y, s.s, s.s); }
      c.globalAlpha = 1;
      planets.forEach((p, i) => {
        const y = sy(p.y); if (y < -120 || y > H + 120) return;
        const next = i === maxIdx + 1;
        c.strokeStyle = 'rgba(255,255,255,' + (next ? 0.45 : 0.15) + ')'; c.lineWidth = next ? 2 : 1; c.setLineDash([6, 8]);
        c.beginPath(); c.arc(p.x, y, orbitR(p), 0, 6.283); c.stroke(); c.setLineDash([]);
        const gr = c.createRadialGradient(p.x - p.r * 0.3, y - p.r * 0.3, 2, p.x, y, p.r);
        gr.addColorStop(0, 'hsl(' + p.hue + ',85%,75%)'); gr.addColorStop(1, 'hsl(' + p.hue + ',70%,40%)');
        c.shadowColor = 'hsl(' + p.hue + ',80%,60%)'; c.shadowBlur = 20; c.fillStyle = gr;
        c.beginPath(); c.arc(p.x, y, p.r, 0, 6.283); c.fill(); c.shadowBlur = 0;
      });
      trail.forEach((q, i) => { c.globalAlpha = i / trail.length * 0.5; c.fillStyle = '#9fe8ff'; c.beginPath(); c.arc(q.x, sy(q.y), 2 + i * 0.15, 0, 6.283); c.fill(); });
      c.globalAlpha = 1;
      if (P.mode === 'orbit' && A.state === 'play') {         // aim guide along the tangent
        const tx = -Math.sin(P.ang) * P.dir, ty = Math.cos(P.ang) * P.dir;
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.setLineDash([4, 8]);
        c.beginPath(); c.moveTo(P.x, sy(P.y)); c.lineTo(P.x + tx * 130, sy(P.y) + ty * 130); c.stroke(); c.setLineDash([]);
      }
      c.shadowColor = '#fff'; c.shadowBlur = 14; c.fillStyle = '#fff';
      c.beginPath(); c.arc(P.x, sy(P.y), 7, 0, 6.283); c.fill(); c.shadowBlur = 0;
      A.drawParts(c, parts.map(p => ({ ...p, y: p.y - camY })));
      if (A.state === 'play' && A.score === 0) A.text(c, 'Tap to launch toward the next planet', W / 2, H - 50, 15, 'rgba(255,255,255,.7)', 'center', 600);
    }
  });
})();
