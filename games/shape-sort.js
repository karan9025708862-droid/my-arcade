(function () {
  const A = Arcade, COLS = ['#ff6b6b', '#ffd23f', '#3fa7ff', '#3ddc97', '#c77dff', '#ff9f43'];
  let item, lives, leftShape, wait, shake, parts, hurt;
  const binY = () => A.H * 0.76;
  const speed = () => Math.min(130 + A.score * 4.5, 380) * A.mult;

  function spawn() { item = { shape: Math.random() < 0.5 ? 'circle' : 'square', y: -30, col: A.pick(COLS), rot: 0 }; }
  function shapePath(c, s, x, y, r) {
    c.beginPath();
    if (s === 'circle') c.arc(x, y, r, 0, 6.283);
    else c.rect(x - r, y - r, r * 2, r * 2);
  }
  function lose() { lives--; shake = 0.3; hurt = 0.3; A.beep(150, 0.25, 'sawtooth'); if (lives <= 0) A.over(); }
  function choose(side) {
    if (!item) return;
    const ok = (side === 'left') === (item.shape === leftShape);
    const x = side === 'left' ? A.W * 0.26 : A.W * 0.74;
    if (ok) {
      A.add(1); A.beep(600 + (A.score % 10) * 40, 0.1, 'triangle'); A.burst(parts, x, binY() + 20, item.col, 12, 180);
      if (A.score % 10 === 0) { leftShape = leftShape === 'circle' ? 'square' : 'circle'; A.toast('Bins swapped!'); }
    } else lose();
    item = null; wait = 0.15;
  }

  A.run({
    id: 'shape-sort', tiers: [10, 30],
    reset() { lives = 3; leftShape = 'circle'; wait = 0.5; item = null; shake = 0; hurt = 0; parts = []; },
    update(dt) {
      shake = Math.max(0, shake - dt); hurt = Math.max(0, hurt - dt);
      if (!item) { wait -= dt; if (wait <= 0) spawn(); }
      else { item.y += speed() * dt; item.rot += dt; if (item.y > binY() - 10) { item = null; wait = 0.3; lose(); } }
      A.stepParts(parts, dt);
    },
    idle(dt) { A.stepParts(parts, dt); },
    pointer(x) { choose(x < A.W / 2 ? 'left' : 'right'); },
    key(c) { if (c === 'ArrowLeft' || c === 'KeyA') choose('left'); else if (c === 'ArrowRight' || c === 'KeyD') choose('right'); },
    draw(c, W, H) {
      c.fillStyle = hurt > 0 ? '#2a1020' : '#12153a'; c.fillRect(0, 0, W, H);
      c.save(); if (shake > 0) c.translate(Math.sin(shake * 80) * 6, 0);
      const by = binY(), bh = H * 0.15, bw = W * 0.4;
      [['left', W * 0.06, leftShape], ['right', W * 0.54, leftShape === 'circle' ? 'square' : 'circle']].forEach(([, x, s]) => {
        c.fillStyle = 'rgba(255,255,255,.1)'; A.rr(c, x, by, bw, bh, 18); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; A.rr(c, x, by, bw, bh, 18); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.85)'; shapePath(c, s, x + bw / 2, by + bh / 2, 24); c.fill();
      });
      A.text(c, '◀ tap left', W * 0.26, by + bh + 22, 13, 'rgba(255,255,255,.5)', 'center', 600);
      A.text(c, 'tap right ▶', W * 0.74, by + bh + 22, 13, 'rgba(255,255,255,.5)', 'center', 600);
      if (item) {
        c.save(); c.translate(W / 2, item.y); c.rotate(Math.sin(item.rot * 3) * 0.2);
        c.shadowColor = item.col; c.shadowBlur = 20; c.fillStyle = item.col; shapePath(c, item.shape, 0, 0, 30); c.fill(); c.restore();
      }
      c.shadowBlur = 0; A.drawParts(c, parts);
      for (let i = 0; i < 3; i++) A.text(c, i < lives ? '❤️' : '🖤', W / 2 + (i - 1) * 34, H * 0.13, 26);
      c.restore();
    }
  });
})();
