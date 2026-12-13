(function () {
  const A = Arcade, N = 3;
  const HUES = [350, 25, 50, 140, 175, 205, 250, 285, 320];
  let seq, phase, t, wait, inIdx, lit, litT, bad;

  const geom = () => {
    const size = Math.min(A.W * 0.92, A.H * 0.6), gap = size * 0.04, tile = (size - gap * (N - 1)) / N;
    return { x0: (A.W - size) / 2, y0: A.H * 0.52 - size / 2 + 16, tile, gap };
  };
  const tileAt = (x, y) => {
    const g = geom();
    for (let i = 0; i < 9; i++) {
      const tx = g.x0 + (i % N) * (g.tile + g.gap), ty = g.y0 + Math.floor(i / N) * (g.tile + g.gap);
      if (x >= tx && x <= tx + g.tile && y >= ty && y <= ty + g.tile) return i;
    }
    return -1;
  };
  const tone = i => 260 + i * 55;

  function press(i) {
    if (phase !== 'input' || i < 0) return;
    lit = i; litT = 0.22; A.beep(tone(i), 0.18, 'triangle');
    if (i === seq[inIdx]) {
      inIdx++;
      if (inIdx === seq.length) { A.add(1); phase = 'wait'; wait = 0.9; }
    } else { bad = i; A.over(); }
  }

  A.run({
    id: 'memory-flash', tiers: [5, 12],
    reset() { seq = []; phase = 'wait'; wait = 0.7; t = 0; inIdx = 0; lit = -1; litT = 0; bad = -1; },
    update(dt) {
      if (litT > 0) { litT -= dt; if (litT <= 0 && phase !== 'show') lit = -1; }
      if (phase === 'wait') {
        wait -= dt;
        if (wait <= 0) { seq.push(Math.floor(Math.random() * 9)); phase = 'show'; t = -0.35; lit = -1; }
      } else if (phase === 'show') {
        t += dt;
        const on = Math.max(0.2, 0.55 - A.score * 0.02) / A.mult, gap = 0.18 / A.mult, step = on + gap;
        if (t < 0) { lit = -1; return; }
        const idx = Math.floor(t / step);
        if (idx >= seq.length) { phase = 'input'; inIdx = 0; lit = -1; return; }
        const nl = (t - idx * step) < on ? seq[idx] : -1;
        if (nl !== lit) { lit = nl; if (nl >= 0) A.beep(tone(nl), 0.2, 'triangle'); }
      }
    },
    pointer(x, y) { press(tileAt(x, y)); },
    key(c) { const m = /^(Digit|Numpad)([1-9])$/.exec(c); if (m) press(+m[2] - 1); },
    draw(c, W, H) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a1840'); g.addColorStop(1, '#0b0d1e');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const msg = A.state !== 'play' ? 'Memory Flash' : phase === 'show' ? 'Watch the pattern…' : phase === 'input' ? 'Your turn!' : 'Get ready…';
      A.text(c, msg, W / 2, H * 0.17, 26, '#fff');
      A.text(c, 'Round ' + (seq.length || 1) + (phase === 'input' ? '  ·  ' + inIdx + '/' + seq.length : ''), W / 2, H * 0.17 + 30, 15, 'rgba(255,255,255,.65)', 'center', 600);
      const gm = geom();
      for (let i = 0; i < 9; i++) {
        const x = gm.x0 + (i % N) * (gm.tile + gm.gap), y = gm.y0 + Math.floor(i / N) * (gm.tile + gm.gap), on = lit === i;
        c.fillStyle = i === bad ? '#ff2d4d' : 'hsl(' + HUES[i] + ',' + (on ? 90 : 45) + '%,' + (on ? 62 : 26) + '%)';
        if (on) { c.shadowColor = 'hsl(' + HUES[i] + ',90%,60%)'; c.shadowBlur = 28; }
        A.rr(c, x, y, gm.tile, gm.tile, 16); c.fill(); c.shadowBlur = 0;
      }
    }
  });
})();
