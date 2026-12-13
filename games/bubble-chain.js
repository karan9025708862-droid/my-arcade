(function () {
  const A = Arcade, COLS = 8, ROWS = 11;
  const PAL = ['#ff5a7a', '#ffd23f', '#3fa7ff', '#3ddc97', '#c77dff'];
  let grid, ncol, pushT, cell, ox, oy, parts, pops;

  const layout = () => { cell = Math.floor(Math.min(A.W * 0.96 / COLS, (A.H - 170) / ROWS)); ox = (A.W - cell * COLS) / 2; oy = A.H - 28 - cell * ROWS; };
  const bx = c => ox + c * cell + cell / 2, by = r => oy + (ROWS - 1 - r) * cell + cell / 2;
  const interval = () => Math.max(2.6, 8 - A.score * 0.012) / A.mult;

  function pushRow() {
    for (let c = 0; c < COLS; c++) {
      grid[c].unshift(Math.floor(Math.random() * ncol));
      if (grid[c].length > ROWS) { A.burst(parts, bx(c), oy, '#ff4d6d', 20); A.over(); }
    }
    pushT = interval();
  }
  function group(c0, r0) {
    const col = grid[c0][r0], seen = new Set([c0 + ',' + r0]), st = [[c0, r0]], out = [];
    while (st.length) {
      const [c, r] = st.pop(); out.push([c, r]);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr, k = nc + ',' + nr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= grid[nc].length || seen.has(k) || grid[nc][nr] !== col) continue;
        seen.add(k); st.push([nc, nr]);
      }
    }
    return out;
  }

  A.run({
    id: 'bubble-chain', tiers: [30, 120],
    reset() {
      layout(); ncol = A.mult < 0.9 ? 3 : A.mult > 1.1 ? 5 : 4; parts = []; pops = [];
      grid = Array.from({ length: COLS }, () => Array.from({ length: 5 }, () => Math.floor(Math.random() * ncol)));
      pushT = interval();
    },
    resize() { layout(); },
    update(dt) {
      pushT -= dt; if (pushT <= 0) pushRow();
      A.stepParts(parts, dt);
    },
    idle(dt) { A.stepParts(parts, dt); },
    pointer(x, y) {
      const c = Math.floor((x - ox) / cell), r = ROWS - 1 - Math.floor((y - oy) / cell);
      if (c < 0 || c >= COLS || r < 0 || r >= grid[c].length) return;
      const g = group(c, r);
      if (g.length < 2) { A.beep(160, 0.08, 'square', 0.06); return; }
      const col = PAL[grid[c][r]], rm = new Set(g.map(p => p[0] + ',' + p[1]));
      g.forEach(([gc, gr]) => A.burst(parts, bx(gc), by(gr), col, 4, 180));
      for (let cc = 0; cc < COLS; cc++) grid[cc] = grid[cc].filter((_, rr) => !rm.has(cc + ',' + rr));
      A.add(g.length * (g.length - 1)); pushT += Math.min(1.5, g.length * 0.15);
      A.beep(380 + Math.min(g.length, 12) * 45, 0.14, 'triangle');
      if (g.length >= 6) A.toast('Chain x' + g.length + '!');
    },
    draw(c, W, H) {
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#171a44'); gr.addColorStop(1, '#0b0d1e');
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.05)'; A.rr(c, ox - 4, oy - 4, cell * COLS + 8, cell * ROWS + 8, 14); c.fill();
      c.strokeStyle = 'rgba(255,90,110,.6)'; c.setLineDash([8, 8]); c.lineWidth = 2;
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + cell * COLS, oy); c.stroke(); c.setLineDash([]);
      for (let cc = 0; cc < COLS; cc++) for (let r = 0; r < grid[cc].length; r++) {
        const x = bx(cc), y = by(r), rad = cell * 0.44, col = PAL[grid[cc][r]];
        const g = c.createRadialGradient(x - rad * 0.35, y - rad * 0.35, 2, x, y, rad);
        g.addColorStop(0, '#fff'); g.addColorStop(0.25, col); g.addColorStop(1, col);
        c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 6.283); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.stroke();
      }
      A.drawParts(c, parts);
      const bw = Math.min(W * 0.8, 340), bxx = (W - bw) / 2, byy = oy - 22;     // time until the next row
      c.fillStyle = 'rgba(255,255,255,.12)'; A.rr(c, bxx, byy, bw, 8, 4); c.fill();
      c.fillStyle = pushT < 1.5 ? '#ff4d6d' : '#ffb86b'; A.rr(c, bxx, byy, Math.max(8, bw * A.clamp(1 - pushT / interval(), 0, 1)), 8, 4); c.fill();
      A.text(c, 'Next row incoming', W / 2, byy - 12, 12, 'rgba(255,255,255,.55)', 'center', 600);
    }
  });
})();
