"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreLabel = document.getElementById("score");
const livesLabel = document.getElementById("lives");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start");
const motionStatus = document.getElementById("motion-status");
const W = canvas.width;
const H = canvas.height;
const keys = new Set();
const plane = { x: W / 2, y: H - 130, lives: 3, invulnerable: 0 };
let guns = [];
let shots = [];
let bullets = [];
let explosions = [];
let score = 0;
let running = false;
let lastTime = 0;
let scroll = 0;
let spawnTimer = 0;
let fireCooldown = 0;
let tilt = null;
let tiltOrigin = null;

function reset() {
  plane.x = W / 2;
  plane.y = H - 130;
  plane.lives = 3;
  plane.invulnerable = 0;
  guns = [];
  shots = [];
  bullets = [];
  explosions = [];
  score = 0;
  scroll = 0;
  spawnTimer = 0.6;
  fireCooldown = 0;
  keys.clear();
  tiltOrigin = null;
  tilt = null;
  updateHud();
}

function updateHud() {
  scoreLabel.textContent = score;
  livesLabel.textContent = "♥ ".repeat(plane.lives).trim() || "—";
}

function start() {
  reset();
  overlay.hidden = true;
  running = true;
  lastTime = 0;
  requestAnimationFrame(frame);
}

function fireGun() {
  if (!running || fireCooldown > 0) return;
  bullets.push({ x: plane.x, y: plane.y - 36 });
  fireCooldown = 0.35;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function update(dt) {
  scroll += 85 * dt;
  plane.invulnerable = Math.max(0, plane.invulnerable - dt);
  fireCooldown = Math.max(0, fireCooldown - dt);
  let dx = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
  let dy = (keys.has("ArrowDown") ? 1 : 0) - (keys.has("ArrowUp") ? 1 : 0);
  if (tilt) {
    dx += clamp(tilt.x / 20, -1, 1);
    dy += clamp(tilt.y / 20, -1, 1);
  }
  plane.x = clamp(plane.x + dx * 240 * dt, 24, W - 24);
  plane.y = clamp(plane.y + dy * 240 * dt, 60, H - 35);

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    guns.push({ x: 45 + Math.random() * (W - 90), y: -30, timer: 0.8 + Math.random() });
    spawnTimer = 1.5 + Math.random() * 1.1;
  }
  for (const gun of guns) {
    gun.y += 85 * dt;
    gun.timer -= dt;
    if (gun.timer <= 0 && gun.y > 0 && gun.y < H) {
      const angle = Math.atan2(plane.y - gun.y, plane.x - gun.x);
      shots.push({ x: gun.x, y: gun.y, vx: Math.cos(angle) * 185, vy: Math.sin(angle) * 185 });
      gun.timer = 1.8;
    }
  }
  for (const shot of shots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (plane.invulnerable <= 0 && Math.hypot(shot.x - plane.x, shot.y - plane.y) < 20) {
      shot.hit = true;
      plane.lives--;
      plane.invulnerable = 1.5;
      updateHud();
      if (plane.lives <= 0) endGame();
    }
  }
  for (const bullet of bullets) {
    bullet.y -= 500 * dt;
    for (const gun of guns) {
      if (!gun.hit && Math.hypot(bullet.x - gun.x, bullet.y - gun.y) < 26) {
        gun.hit = true;
        bullet.hit = true;
        explosions.push({ x: gun.x, y: gun.y, life: 0.4 });
        score += 100;
        updateHud();
        break;
      }
    }
  }
  for (const explosion of explosions) {
    explosion.y += 85 * dt;
    explosion.life -= dt;
  }
  guns = guns.filter(gun => !gun.hit && gun.y < H + 30);
  shots = shots.filter(shot => !shot.hit && shot.x > -10 && shot.x < W + 10 && shot.y > -10 && shot.y < H + 10);
  bullets = bullets.filter(bullet => !bullet.hit && bullet.y > -20);
  explosions = explosions.filter(explosion => explosion.life > 0);
}

function endGame() {
  running = false;
  document.getElementById("overlay-kicker").textContent = "MISSION COMPLETE";
  document.getElementById("overlay-title").textContent = "Nice flying, pilot.";
  document.getElementById("overlay-copy").textContent = `You scored ${score} points. Ready for another run?`;
  startButton.firstChild.textContent = "Fly again ";
  overlay.hidden = false;
}

function drawGround() {
  ctx.fillStyle = "#719b7c";
  ctx.fillRect(0, 0, W, H);
  const offset = scroll % 180;
  for (let row = -1; row < 5; row++) {
    const y = row * 180 + offset;
    ctx.fillStyle = "#83a989";
    ctx.fillRect(0, y, W, 2);
    ctx.fillStyle = "#668e70";
    ctx.fillRect(75, y + 24, 3, 70);
    ctx.fillRect(330, y + 88, 3, 66);
    ctx.fillStyle = "#92b394";
    ctx.fillRect(120, y + 115, 35, 3);
    ctx.fillRect(370, y + 35, 42, 3);
    for (const x of [25, 205, 430]) {
      ctx.fillStyle = "#567f62";
      ctx.beginPath();
      ctx.arc(x, y + 55, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#60896a";
      ctx.beginPath();
      ctx.arc(x - 3, y + 51, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function draw() {
  drawGround();
  for (const gun of guns) {
    ctx.save();
    ctx.translate(gun.x, gun.y);
    ctx.fillStyle = "#405c4b";
    ctx.fillRect(-18, -18, 36, 36);
    ctx.fillStyle = "#2d453c";
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(Math.atan2(plane.y - gun.y, plane.x - gun.x));
    ctx.fillStyle = "#273c34";
    ctx.fillRect(0, -4, 23, 8);
    ctx.restore();
  }
  ctx.fillStyle = "#ffe09b";
  for (const shot of shots) {
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fff2b0";
  for (const bullet of bullets) {
    ctx.fillRect(bullet.x - 2, bullet.y - 7, 4, 14);
  }
  for (const explosion of explosions) {
    ctx.fillStyle = explosion.life > 0.2 ? "#f8d583" : "#e78550";
    ctx.beginPath();
    ctx.arc(explosion.x, explosion.y, (0.4 - explosion.life) * 70 + 8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plane.invulnerable <= 0 || Math.floor(plane.invulnerable * 10) % 2 === 0) {
    ctx.save();
    ctx.translate(plane.x, plane.y);
    ctx.fillStyle = "#293d3b66";
    ctx.beginPath();
    ctx.ellipse(6, 9, 25, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#273c34";
    ctx.fillRect(-3, -37, 6, 16);
    ctx.fillStyle = "#eee9ce";
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(7, -13);
    ctx.lineTo(29, 7);
    ctx.lineTo(29, 14);
    ctx.lineTo(7, 7);
    ctx.lineTo(6, 23);
    ctx.lineTo(14, 29);
    ctx.lineTo(14, 33);
    ctx.lineTo(0, 29);
    ctx.lineTo(-14, 33);
    ctx.lineTo(-14, 29);
    ctx.lineTo(-6, 23);
    ctx.lineTo(-7, 7);
    ctx.lineTo(-29, 14);
    ctx.lineTo(-29, 7);
    ctx.lineTo(-7, -13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d6975b";
    ctx.fillRect(-4, -11, 8, 16);
    ctx.restore();
  }
}

function frame(time) {
  if (!running) return;
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
  lastTime = time;
  update(dt);
  draw();
  if (running) requestAnimationFrame(frame);
}

startButton.addEventListener("click", start);
document.getElementById("fire").addEventListener("click", fireGun);
window.addEventListener("keydown", event => {
  if (event.key.startsWith("Arrow") || event.code === "Space") {
    event.preventDefault();
    keys.add(event.key);
    if (event.code === "Space" && !event.repeat) fireGun();
  }
});
window.addEventListener("keyup", event => keys.delete(event.key));
window.addEventListener("blur", () => keys.clear());
document.addEventListener("visibilitychange", () => { lastTime = 0; });

canvas.addEventListener("pointerdown", event => {
  if (!running) return;
  canvas.setPointerCapture(event.pointerId);
  movePointer(event);
});
canvas.addEventListener("pointermove", event => {
  if (canvas.hasPointerCapture(event.pointerId)) movePointer(event);
});
function movePointer(event) {
  const rect = canvas.getBoundingClientRect();
  plane.x = clamp((event.clientX - rect.left) * W / rect.width, 24, W - 24);
  plane.y = clamp((event.clientY - rect.top) * H / rect.height, 60, H - 35);
}

document.getElementById("motion").addEventListener("click", async () => {
  if (!window.DeviceOrientationEvent) {
    motionStatus.textContent = "Tilt is unavailable on this device. Drag the plane to steer.";
    return;
  }
  try {
    if (typeof DeviceOrientationEvent.requestPermission === "function" &&
        await DeviceOrientationEvent.requestPermission() !== "granted") {
      motionStatus.textContent = "Tilt permission was denied. Drag the plane to steer.";
      return;
    }
    tiltOrigin = null;
    window.addEventListener("deviceorientation", handleOrientation);
    motionStatus.textContent = "Tilt enabled. Hold your device comfortably to calibrate.";
  } catch {
    motionStatus.textContent = "Could not enable tilt. Drag the plane to steer.";
  }
});

function handleOrientation(event) {
  if (event.gamma === null || event.beta === null) return;
  if (!tiltOrigin) tiltOrigin = { x: event.gamma, y: event.beta };
  tilt = { x: event.gamma - tiltOrigin.x, y: event.beta - tiltOrigin.y };
}

draw();
