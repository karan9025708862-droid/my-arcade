(function () {
  const A = Arcade, CARS = ['#ff5a5f', '#3fa7ff', '#c77dff', '#3ddc97', '#ff9f43'];
  let lane, px, obs, acc, off, parts, t = 0, lastFree = 1;
  const road = () => Math.min(A.W * 0.92, 380), laneW = () => road() / 3, rx = () => (A.W - road()) / 2;
  const lx = l => rx() + (l + 0.5) * laneW();
  const carW = () => laneW() * 0.56, carH = () => carW() * 1.8, py = () => A.H * 0.8;
  const speed = () => Math.min(280 + A.score * 4.5, 560) * A.mult;
  const gap = () => Math.max(A.H * 0.3, A.H * 0.46 - A.score * 2.2);

  // Fair spawning: the open lane of each row is never more than one lane away from the previous row's open lane.
  function spawnRow() {
    const two = A.score > 8 && Math.random() < 0.35;
    let free;
    if (two) free = [A.clamp(lastFree + A.pick([-1, 0, 1]), 0, 2)];
    else { const blockedLane = A.pick([0, 1, 2]); free = [0, 1, 2].filter(l => l !== blockedLane); }
    const blocked = [0, 1, 2].filter(l => !free.includes(l));
    blocked.forEach(l => obs.push({ l, y: -carH(), col: A.pick(CARS), scored: false, coin: false }));
    lastFree = free.reduce((b, l) => Math.abs(l - lastFree) < Math.abs(b - lastFree) ? l : b, free[0]);
    if (Math.random() < 0.55) obs.push({ l: A.pick(free), y: -carH() - gap() * 0.5, coin: true, taken: false });
  }
  const go = d => { lane = A.clamp(lane + d, 0, 2); A.beep(300, 0.04, 'triangle', 0.07); };

  A.run({
    id: 'lane-runner', tiers: [15, 50],
    reset() { lane = 1; lastFree = 1; px = lx(1); obs = []; acc = gap(); off = 0; parts = []; t = 0; },
    update(dt) {
      t += dt; const sp = speed(); off = (off + sp * dt) % 80;
      px += (lx(lane) - px) * Math.min(1, dt * 16);
      acc += sp * dt; if (acc >= gap()) { acc = 0; spawnRow(); }
      for (const o of obs) {
        o.y += sp * dt;
        if (o.coin) {
          if (!o.taken && Math.abs(lx(o.l) - px) < carW() * 0.7 && Math.abs(o.y - py()) < carH() * 0.6) { o.taken = true; A.add(3); A.beep(900, 0.1, 'triangle'); A.burst(parts, lx(o.l), o.y, '#ffe66b', 10, 160); }
        } else {
          if (!o.scored && o.y > py() + carH()) { o.scored = true; A.add(1); }
          if (Math.abs(lx(o.l) - px) < carW() * 0.9 && Math.abs(o.y - py()) < carH() * 0.9) { A.burst(parts, px, py(), '#ff9f43', 28, 260); return A.over(); }
        }
      }
      obs = obs.filter(o => o.y < A.H + 120 && !o.taken);
      A.stepParts(parts, dt);
    },
    idle(dt) { A.stepParts(parts, dt); },
    pointer(x) { go(x < A.W / 2 ? -1 : 1); },
    key(c) { if (c === 'ArrowLeft' || c === 'KeyA') go(-1); else if (c === 'ArrowRight' || c === 'KeyD') go(1); },
    draw(c, W, H) {
      c.fillStyle = '#17331f'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#2a2d3a'; c.fillRect(rx(), 0, road(), H);
      c.fillStyle = '#fff'; c.fillRect(rx() - 4, 0, 4, H); c.fillRect(rx() + road(), 0, 4, H);
      c.fillStyle = 'rgba(255,255,255,.6)';
      for (let l = 1; l < 3; l++) for (let y = -80 + off; y < H; y += 80) c.fillRect(rx() + l * laneW() - 2, y, 4, 40);
      const car = (x, y, col, player) => {
        const w = carW(), h = carH();
        c.fillStyle = 'rgba(0,0,0,.3)'; A.rr(c, x - w / 2 + 3, y - h / 2 + 4, w, h, 10); c.fill();
        c.fillStyle = col; A.rr(c, x - w / 2, y - h / 2, w, h, 10); c.fill();
        c.fillStyle = 'rgba(20,30,50,.85)'; A.rr(c, x - w * 0.36, y - h * (player ? 0.22 : 0.05), w * 0.72, h * 0.28, 5); c.fill();
        c.fillStyle = player ? '#fff7b0' : '#ff3b3b';
        c.fillRect(x - w * 0.4, y + (player ? -h / 2 + 3 : h / 2 - 7), w * 0.22, 4); c.fillRect(x + w * 0.18, y + (player ? -h / 2 + 3 : h / 2 - 7), w * 0.22, 4);
      };
      for (const o of obs) {
        if (o.coin) {
          c.shadowColor = '#ffe66b'; c.shadowBlur = 14; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(lx(o.l), o.y, 13, 0, 6.283); c.fill(); c.shadowBlur = 0;
          A.text(c, '$', lx(o.l), o.y + 1, 15, '#8a5a00');
        } else car(lx(o.l), o.y, o.col, false);
      }
      car(px, py(), '#4de1ff', true);
      A.drawParts(c, parts);
      A.text(c, '◀ tap left        tap right ▶', W / 2, H - 22, 13, 'rgba(255,255,255,.55)', 'center', 600);
    }
  });
})();
