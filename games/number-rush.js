(function () {
  const A = Arcade, N = 4, MAXT = 60;
  let tiles, sel, target, time, shake, flash, flashCol, popped;

  const geom = () => {
    const size = Math.min(A.W * 0.92, A.H * 0.5), gap = size * 0.035, tile = (size - gap * (N - 1)) / N;
    return { x0: (A.W - size) / 2, y0: A.H * 0.4, tile, gap };
  };
  const tileAt = (x, y) => {
    const g = geom();
    for (let i = 0; i < N * N; i++) {
      const tx = g.x0 + (i % N) * (g.tile + g.gap), ty = g.y0 + Math.floor(i / N) * (g.tile + g.gap);
      if (x >= tx && x <= tx + g.tile && y >= ty && y <= ty + g.tile) return i;
    }
    return -1;
  };
  const newTarget = () => {                       // always reachable from the board
    const k = Math.random() < (A.mult > 1.1 ? 0.7 : A.mult < 0.9 ? 0.15 : 0.4) ? 3 : 2;
    const idx = []; while (idx.length < k) { const i = Math.floor(Math.random() * N * N); if (!idx.includes(i)) idx.push(i); }
    target = idx.reduce((s, i) => s + tiles[i], 0);
  };
  const sum = () => sel.reduce((s, i) => s + tiles[i], 0);

  function tap(i) {
    if (i < 0) return;
    const at = sel.indexOf(i);
    if (at >= 0) { sel.splice(at, 1); A.beep(300, 0.05); return; }
    sel.push(i); A.beep(420 + sel.length * 60, 0.06, 'triangle');
    const s = sum();
    if (s === target) {
      A.add(1); time = Math.min(MAXT, time + 3); popped = sel.slice(); flash = 0.3; flashCol = '#3ddc97';
      sel.forEach(j => tiles[j] = 1 + Math.floor(Math.random() * 9)); sel = []; newTarget();
      A.beep(780, 0.15, 'triangle'); A.toast('+3s');
    } else if (s > target) {
      sel = []; time -= 3; shake = 0.3; flash = 0.3; flashCol = '#ff4d6d'; A.beep(150, 0.2, 'sawtooth'); A.toast('Too big! -3s');
    }
  }

  A.run({
    id: 'number-rush', tiers: [5, 15],
    reset() { tiles = Array.from({ length: N * N }, () => 1 + Math.floor(Math.random() * 9)); sel = []; time = 40; shake = 0; flash = 0; popped = []; newTarget(); },
    update(dt) {
      time -= dt * A.mult; shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);
      if (time <= 0) { time = 0; A.over(); }
    },
    pointer(x, y) { tap(tileAt(x, y)); },
    draw(c, W, H) {
      c.fillStyle = '#10143a'; c.fillRect(0, 0, W, H);
      if (flash > 0) { c.fillStyle = flashCol; c.globalAlpha = flash * 0.5; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
      A.text(c, 'MAKE', W / 2, H * 0.12, 15, 'rgba(255,255,255,.6)', 'center', 700);
      A.text(c, String(target), W / 2, H * 0.2, 64, '#ffe66b');
      A.text(c, 'Sum: ' + sum(), W / 2, H * 0.29, 18, 'rgba(255,255,255,.75)', 'center', 600);
      const bw = Math.min(W * 0.8, 360), bx = (W - bw) / 2, by = H * 0.34;
      c.fillStyle = 'rgba(255,255,255,.12)'; A.rr(c, bx, by, bw, 10, 5); c.fill();
      c.fillStyle = time < 10 ? '#ff4d6d' : '#3ddc97'; A.rr(c, bx, by, Math.max(10, bw * time / MAXT), 10, 5); c.fill();
      c.save(); if (shake > 0) c.translate(Math.sin(shake * 90) * 6, 0);
      const g = geom();
      for (let i = 0; i < N * N; i++) {
        const x = g.x0 + (i % N) * (g.tile + g.gap), y = g.y0 + Math.floor(i / N) * (g.tile + g.gap), on = sel.includes(i);
        c.fillStyle = on ? '#ffb86b' : '#272d63'; A.rr(c, x, y, g.tile, g.tile, 14); c.fill();
        A.text(c, String(tiles[i]), x + g.tile / 2, y + g.tile / 2 + 2, g.tile * 0.5, on ? '#1b1230' : '#fff');
      }
      c.restore();
    }
  });
})();
