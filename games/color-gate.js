(function () {
  const A = Arcade, COL = ['#ff5a5f', '#ffd23f', '#3fa7ff', '#3ddc97'], TH = 28, R = 17;
  let ball, gates, parts, t = 0;
  const bY = () => A.H * 0.76;
  const speed = () => Math.min(150 + Math.floor(A.score / 10) * 28, 380) * A.mult;
  const spacing = () => Math.max(240, A.H * 0.3);

  function nextGate() {
    const last = gates[gates.length - 1];
    const prev = last ? last.ci : ball.ci;
    const ci = (prev + A.pick([0, 1, 2, 3])) % 4;          // never more than 2 taps away
    gates.push({ y: last ? last.y - spacing() : bY() - speed() * 3.2, ci, st: 0 });
  }
  function cycle(d) { ball.ci = (ball.ci + d + 4) % 4; A.beep(300 + ball.ci * 90, 0.05, 'triangle'); }

  A.run({
    id: 'color-gate', tiers: [10, 30],
    reset() {
      ball = { ci: 0 }; gates = []; parts = []; t = 0; nextGate();
      while (gates[gates.length - 1].y > -60) nextGate();
    },
    update(dt) {
      t += dt; const sp = speed(), by = bY();
      for (const g of gates) {
        g.y += sp * dt;
        if (g.st === 0 && g.y + TH / 2 >= by - R) {
          if (g.ci !== ball.ci) { g.st = -1; A.burst(parts, A.W / 2, by, COL[ball.ci], 24); return A.over(); }
          g.st = 1;
        } else if (g.st === 1 && g.y - TH / 2 > by + R) {
          g.st = 2; A.add(1); A.beep(560 + (A.score % 10) * 45, 0.08, 'triangle'); A.burst(parts, A.W / 2, by, COL[ball.ci], 10, 160);
        }
      }
      gates = gates.filter(g => g.y < A.H + 60);
      while (gates[gates.length - 1].y > -60) nextGate();
      A.stepParts(parts, dt);
    },
    idle(dt) { A.stepParts(parts, dt); },
    pointer(x) { cycle(x < A.W / 2 ? -1 : 1); },
    key(c) { if (c === 'ArrowLeft' || c === 'KeyA') cycle(-1); else if (['ArrowRight', 'KeyD', 'Space', 'ArrowUp'].includes(c)) cycle(1); },
    draw(c, W, H) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b1f4a'); g.addColorStop(1, '#0b0d1e');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 2;
      for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(W * i / 6, 0); c.lineTo(W * i / 6, H); c.stroke(); }
      for (const gt of gates) {
        c.shadowColor = COL[gt.ci]; c.shadowBlur = 18; c.fillStyle = COL[gt.ci];
        A.rr(c, 8, gt.y - TH / 2, W - 16, TH, 14); c.fill();
      }
      c.shadowBlur = 0;
      const by = bY(), pulse = 1 + Math.sin(t * 8) * 0.04;
      c.shadowColor = COL[ball.ci]; c.shadowBlur = 24; c.fillStyle = COL[ball.ci];
      c.beginPath(); c.arc(W / 2, by, R * pulse, 0, 6.283); c.fill(); c.shadowBlur = 0;
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, by, R * pulse + 4, 0, 6.283); c.stroke();
      A.drawParts(c, parts);
      for (let i = 0; i < 4; i++) {                       // colour wheel preview
        const x = W / 2 + (i - 1.5) * 34, y = H - 38;
        c.globalAlpha = i === ball.ci ? 1 : 0.35; c.fillStyle = COL[i];
        c.beginPath(); c.arc(x, y, i === ball.ci ? 13 : 9, 0, 6.283); c.fill();
      }
      c.globalAlpha = 0.5; A.text(c, '◀ tap left        tap right ▶', W / 2, H - 70, 13, '#fff', 'center', 600); c.globalAlpha = 1;
    }
  });
})();
