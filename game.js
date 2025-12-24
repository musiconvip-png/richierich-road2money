(() => {
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');

  const scoreEl = document.getElementById('score');
  const timeEl = document.getElementById('time');
  const overlay = document.getElementById('overlay');
  const subtitleEl = document.getElementById('subtitle');
  const playBtn = document.getElementById('playBtn');
  const howBtn = document.getElementById('howBtn');
  const howText = document.getElementById('howText');
  const touchWrap = document.getElementById('touch');
  const upBtn = document.getElementById('upBtn');
  const downBtn = document.getElementById('downBtn');

  function fitCanvas() {
    const maxW = Math.min(980, window.innerWidth - 20);
    const maxH = Math.min(560, Math.floor(window.innerHeight * 0.72));
    const aspect = 980 / 560;
    let w = maxW;
    let h = Math.floor(w / aspect);
    if (h > maxH) { h = maxH; w = Math.floor(h * aspect); }
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  const LANES = 3;
  const laneY = [180, 280, 380];

  const world = { t:0, running:false, ended:false, score:0, timeLeft:60, speed:380, spawnObstacleIn:0, spawnCoinIn:0, shake:0 };
  const player = { x:170, lane:1, y:laneY[1], r:30 };

  const obstacles = [];
  const coins = [];
  const particles = [];

  const rand = (a,b) => Math.random()*(b-a)+a;
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));

  function setOverlay(show) { overlay.style.display = show ? 'flex' : 'none'; }
  function isTouchDevice() { return 'ontouchstart' in window || navigator.maxTouchPoints > 0; }
  function setTouchUI(on) { touchWrap.style.display = on ? 'flex' : 'none'; }

  function resetGame() {
    world.t = 0; world.running = true; world.ended = false;
    world.score = 0; world.timeLeft = 60; world.speed = 380;
    world.spawnObstacleIn = 0.55; world.spawnCoinIn = 0.35; world.shake = 0;
    player.lane = 1; player.y = laneY[1];
    obstacles.length = 0; coins.length = 0; particles.length = 0;
    scoreEl.textContent = '0'; timeEl.textContent = '60';
    subtitleEl.textContent = 'ROAD TO MONEY';
  }

  function startGame() { resetGame(); setOverlay(false); setTouchUI(isTouchDevice()); }

  function endGame() {
    if (world.ended) return;
    world.running = false; world.ended = true;
    setOverlay(true); setTouchUI(false);
    subtitleEl.innerHTML = `ROAD TO MONEY<br/><span style="font-size:14px;opacity:.85;letter-spacing:.08em">SCORE: ${Math.floor(world.score)}</span>`;
  }

  function moveLane(dir) {
    if (!world.running) return;
    player.lane = clamp(player.lane + dir, 0, LANES - 1);
    player.y = laneY[player.lane];
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') moveLane(-1);
    if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') moveLane(1);
    if (e.key === 'Enter' && !world.running) startGame();
  });

  let touchStartY = null;
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length) touchStartY = e.touches[0].clientY;
  }, { passive: true });

  canvas.addEventListener('touchend', (e) => {
    if (touchStartY == null) return;
    const endY = (e.changedTouches && e.changedTouches.length) ? e.changedTouches[0].clientY : touchStartY;
    const dy = endY - touchStartY;
    if (Math.abs(dy) > 22) moveLane(dy < 0 ? -1 : 1);
    touchStartY = null;
  }, { passive: true });

  upBtn.addEventListener('click', () => moveLane(-1));
  downBtn.addEventListener('click', () => moveLane(1));

  howBtn.addEventListener('click', () => {
    howText.style.display = (howText.style.display === 'none') ? 'block' : 'none';
  });

  playBtn.addEventListener('click', () => startGame());

  function spawnObstacle() {
    const lane = Math.floor(rand(0, LANES));
    const w = rand(78, 96), h = rand(56, 70);
    obstacles.push({ x: canvas.width + 120, y: laneY[lane], lane, w, h, kind: Math.random() < 0.75 ? 'SELL' : 'HAND' });
  }

  function spawnCoin() {
    const lane = Math.floor(rand(0, LANES));
    coins.push({ x: canvas.width + 120, y: laneY[lane], lane, r:16, spin: rand(0, Math.PI * 2) });
  }

  function circleRectCollide(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx - rw/2, Math.min(cx, rx + rw/2));
    const closestY = Math.max(ry - rh/2, Math.min(cy, ry + rh/2));
    const dx = cx - closestX, dy = cy - closestY;
    return (dx*dx + dy*dy) <= cr*cr;
  }

  function addParticles(x, y, n, color) {
    for (let i = 0; i < n; i++) particles.push({ x,y, vx:rand(-160,160), vy:rand(-220,80), life:rand(0.35,0.7), t:0, color });
  }

  function roundRect(x, y, w, h, r, fill) {
    const rr = Math.min(r, w/2, h/2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
    if (fill) ctx.fill();
  }

  function drawBackground() {
    ctx.save();
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 30; i++) {
      const y = (i * 22 + (world.t * 60) % 22) % canvas.height;
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.fillRect(0, y, canvas.width, 1);
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.95;
    const lines = [140, 240, 340, 440];
    lines.forEach((y, idx) => {
      ctx.strokeStyle = idx % 2 ? 'rgba(255,106,0,0.22)' : 'rgba(50,198,255,0.22)';
      ctx.lineWidth = 4;
      ctx.shadowColor = idx % 2 ? 'rgba(255,106,0,0.9)' : 'rgba(50,198,255,0.9)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
      ctx.shadowBlur = 0;
    });
    ctx.restore();
  }

  function drawPlayer() {
    const x = player.x, y = player.y;
    ctx.save();
    ctx.shadowColor = 'rgba(255,106,0,0.55)';
    ctx.shadowBlur = 18;

    // suit
    ctx.fillStyle = 'rgba(10,10,14,0.95)';
    roundRect(x - 28, y - 36, 56, 72, 16, true);

    // white shirt V
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(240,245,255,0.92)';
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 26);
    ctx.lineTo(x, y - 6);
    ctx.lineTo(x + 12, y - 26);
    ctx.closePath();
    ctx.fill();

    // head
    ctx.shadowColor = 'rgba(50,198,255,0.55)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(22,18,18,0.96)';
    ctx.beginPath();
    ctx.arc(x + 6, y - 56, 18, 0, Math.PI * 2);
    ctx.fill();

    // sunglasses
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    roundRect(x - 10, y - 62, 32, 11, 4, true);
    ctx.fillStyle = 'rgba(50,198,255,0.55)';
    ctx.fillRect(x - 7, y - 60, 26, 2);

    // beard
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.beginPath();
    ctx.arc(x + 6, y - 50, 14, 0, Math.PI);
    ctx.fill();

    // arm + money
    ctx.fillStyle = 'rgba(10,10,14,0.95)';
    roundRect(x + 14, y - 18, 30, 18, 9, true);
    ctx.fillStyle = 'rgba(190,255,200,0.92)';
    roundRect(x + 30, y - 24, 22, 14, 4, true);

    ctx.restore();
  }

  function drawObstacle(o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.shadowColor = 'rgba(255,80,40,0.85)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(255,70,30,0.22)';
    roundRect(-o.w/2 - 6, -o.h/2 - 6, o.w + 12, o.h + 12, 14, true);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,70,30,0.78)';
    roundRect(-o.w/2, -o.h/2, o.w, o.h, 12, true);

    ctx.font = '900 22px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(o.kind === 'SELL' ? 'SELL' : '✋', 0, 1);
    ctx.restore();
  }

  function drawCoin(cn) {
    ctx.save();
    ctx.translate(cn.x, cn.y);
    const pulse = 0.7 + 0.3 * Math.sin(world.t * 6 + cn.spin);

    ctx.shadowColor = 'rgba(60,255,120,0.85)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = `rgba(60,255,120,${0.28*pulse})`;
    ctx.beginPath(); ctx.arc(0, 0, cn.r + 8, 0, Math.PI * 2); ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(40,200,90,0.95)';
    ctx.beginPath(); ctx.arc(0, 0, cn.r, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.font = '900 18px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
    ctx.restore();
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.t += dt;
      if (p.t >= p.life) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      const a = 1 - (p.t / p.life);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);
      ctx.restore();
    }
  }

  function step(dt) {
    if (!world.running) return;
    world.t += dt;

    const elapsed = 60 - world.timeLeft;
    world.speed = 380 + elapsed * 8;

    const obstacleRate = clamp(0.56 - elapsed * 0.004, 0.26, 0.56);
    const coinRate = clamp(0.36 - elapsed * 0.002, 0.18, 0.36);

    world.timeLeft -= dt;
    if (world.timeLeft <= 0) { world.timeLeft = 0; timeEl.textContent = '0'; endGame(); return; }
    timeEl.textContent = String(Math.ceil(world.timeLeft));

    world.spawnObstacleIn -= dt;
    if (world.spawnObstacleIn <= 0) { spawnObstacle(); world.spawnObstacleIn = obstacleRate + rand(-0.06, 0.10); }

    world.spawnCoinIn -= dt;
    if (world.spawnCoinIn <= 0) { spawnCoin(); world.spawnCoinIn = coinRate + rand(-0.05, 0.08); }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.x -= world.speed * dt;
      if (o.x < -160) obstacles.splice(i, 1);
    }

    for (let i = coins.length - 1; i >= 0; i--) {
      const cn = coins[i];
      cn.x -= world.speed * 0.95 * dt;
      if (cn.x < -160) coins.splice(i, 1);
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      if (circleRectCollide(player.x, player.y, player.r, o.x, o.y, o.w, o.h)) {
        addParticles(player.x, player.y, 32, 'rgba(255,90,50,0.95)');
        endGame();
        return;
      }
    }

    for (let i = coins.length - 1; i >= 0; i--) {
      const cn = coins[i];
      const dx = cn.x - player.x, dy = cn.y - player.y;
      const rr = (cn.r + player.r) * (cn.r + player.r);
      if (dx*dx + dy*dy <= rr) {
        coins.splice(i, 1);
        world.score += 25;
        addParticles(cn.x, cn.y, 20, 'rgba(80,255,140,0.95)');
      }
    }

    world.score += dt * 8;
    scoreEl.textContent = String(Math.floor(world.score));
  }

  function render(dt) {
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);

    drawBackground();
    for (const cn of coins) drawCoin(cn);
    for (const o of obstacles) drawObstacle(o);
    drawPlayer();
    drawParticles(dt);
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    step(dt);
    render(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  setOverlay(true);
})();
