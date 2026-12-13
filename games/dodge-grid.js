(function () {
  const A = Arcade, N = 4;
  let pl, bombs, phase, timer, anim, parts, shake;
  const geom = () => {
    const size = Math.min(A.W * 0.92, A.H * 0.6), cell = size / N;
    return { x0: (A.W - size) / 2, y0: A.H * 0.54 - size / 2 + 10, cell };
  };
  const cx = c => geom().x0 + (c + 0.5) * geom().cell, cy = r => geom().y0 + (r + 0.5) * geom().cell;
  const warn = () => Math.max(0.55, 1.05 / Math.sqrt(A.mult) - A.score * 0.012);
  const gapT = () => Math.max(0.25, 0.7 - A.score * 0.01);
  const count = () => Math.min(2 + Math.floor(A.score / 3), 9);

  function spawnWave() {
    const cells = []; for (let i = 0; i < N * N; i++) cells.push(i);
    cells.sort(() => Math.random() - 0.5);
    bombs = cells.slice(0, count()).map(i => ({ c: i % N, r: Math.floor(i / N) }));
    const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [pl.c + d[0], pl.r + d[1]])
      .filter(p => p[0] >= 0 && p[0] < N && p[1] >= 0 && p[1] < N);
    const safe = p => !bombs.some(b => b.c === p[0] && b.r === p[1]);
    if (!near.some(safe)) { const p = A.pick(near); bombs = bombs.filter(b => !(b.c === p[0] && b.r === p[1])); }
    phase = 'warn'; timer = warn();
  }
  const hit = () => bombs.some(b => b.c === pl.c && b.r === pl.r);
  function move(dc, dr) {
    const c = pl.c + dc, r = pl.r + dr;
    if (c < 0 || c >= N || r < 0 || r >= N || (!dc && !dr)) return;
    pl.c = c; pl.r = r; A.beep(380, 0.05, 'triangle');
    if (phase === 'boom' && hit()) { A.burst(parts, cx(pl.c), cy(pl.r), '#ffb86b', 20); A.over(); }
  }

  A.run({
    id: 'dodge-grid', tiers: [8, 25],
    reset() { pl = { c: 1, r: 3 }; bombs = []; phase = 'gap'; timer = 0.9; parts = []; shake = 0; anim = 0; },
    update(dt) {
      anim += dt; shake = Math.max(0, shake - dt); timer -= dt;
      if (phase === 'gap' && timer <= 0) spawnWave();
      else if (phase === 'warn' && timer <= 0) {
        phase = 'boom'; timer = 0.28; shake = 0.25; A.beep(120, 0.25, 'sawtooth', 0.14);
        bombs.forEach(b => A.burst(parts, cx(b.c), cy(b.r), '#ff9f43', 8, 160));
        if (hit()) { A.burst(parts, cx(pl.c), cy(pl.r), '#fff', 22); A.over(); }
      } else if (phase === 'boom' && timer <= 0) { A.add(1); A.beep(700, 0.08, 'triangle'); bombs = []; phase = 'gap'; timer = gapT(); }
      A.stepParts(parts, dt);
    },
    idle(dt) { A.stepParts(parts, dt); },
    pointer(x, y) {
      const dx = x - cx(pl.c), dy = y - cy(pl.r);
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0); else move(0, dy > 0 ? 1 : -1);
    },
    key(c) {
      if (c === 'ArrowLeft' || c === 'KeyA') move(-1, 0); else if (c === 'ArrowRight' || c === 'KeyD') move(1, 0);
      else if (c === 'ArrowUp' || c === 'KeyW') move(0, -1); else if (c === 'ArrowDown' || c === 'KeyS') move(0, 1);
    },
    draw(c, W, H) {
      c.fillStyle = '#12112e'; c.fillRect(0, 0, W, H);
      const g = geom(); c.save();
      if (shake > 0) c.translate(Math.sin(shake * 100) * 5, Math.cos(shake * 90) * 4);
      for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) {
        const x = g.x0 + q * g.cell + 3, y = g.y0 + r * g.cell + 3, s = g.cell - 6;
        c.fillStyle = (q + r) % 2 ? '#1d1c46' : '#232256'; A.rr(c, x, y, s, s, 12); c.fill();
        const b = bombs.some(bb => bb.c === q && bb.r === r);
        if (b && phase === 'warn') {
          const a = 0.35 + 0.35 * Math.abs(Math.sin(anim * 14));
          c.fillStyle = 'rgba(255,70,90,' + a + ')'; A.rr(c, x, y, s, s, 12); c.fill();
          A.text(c, '!', x + s / 2, y + s / 2 + 2, s * 0.5, '#fff');
        } else if (b && phase === 'boom') {
          c.shadowColor = '#ff9f43'; c.shadowBlur = 24; c.fillStyle = '#ffb347'; A.rr(c, x, y, s, s, 12); c.fill(); c.shadowBlur = 0;
        }
      }
      const px = cx(pl.c), py = cy(pl.r), s = g.cell * 0.56;
      c.shadowColor = '#4de1ff'; c.shadowBlur = 16; c.fillStyle = '#4de1ff'; A.rr(c, px - s / 2, py - s / 2, s, s, 10); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#0b1b2b'; c.beginPath(); c.arc(px - s * 0.18, py - s * 0.05, s * 0.08, 0, 6.283); c.arc(px + s * 0.18, py - s * 0.05, s * 0.08, 0, 6.283); c.fill();
      A.drawParts(c, parts); c.restore();
      A.text(c, 'Tap anywhere to step that way · avoid the red squares', W / 2, H - 34, 13, 'rgba(255,255,255,.55)', 'center', 600);
    }
  });
})();
