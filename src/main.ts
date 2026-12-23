import './style.css';
import {
  DEFAULT_CONFIG,
  createInitialState,
  fireProjectile,
  startGame,
  stepGame,
  togglePause,
} from './engine/game';
import type { GameState } from './engine/types';

const STORAGE_KEY = 'orbit-defense-best';

const canvas = document.getElementById('arena') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const scoreEl = document.getElementById('score')!;
const waveEl = document.getElementById('wave')!;
const hpEl = document.getElementById('hp')!;
const bestEl = document.getElementById('best')!;
const overlay = document.getElementById('overlay')!;
const overlayTitle = document.getElementById('overlay-title')!;
const overlayDesc = document.getElementById('overlay-desc')!;
const startBtn = document.getElementById('start-btn') as HTMLButtonElement;

const savedBest = Number(localStorage.getItem(STORAGE_KEY) || '0');
let state: GameState = createInitialState(DEFAULT_CONFIG, savedBest);

const keys = new Set<string>();
let mouseDown = false;

function syncHud(): void {
  scoreEl.textContent = String(state.score);
  waveEl.textContent = String(state.wave);
  hpEl.textContent = String(state.hp);
  bestEl.textContent = String(state.bestScore);
  localStorage.setItem(STORAGE_KEY, String(state.bestScore));

  if (state.status === 'idle') {
    overlay.classList.remove('hidden');
  } else if (state.status === 'paused') {
    overlayTitle.textContent = 'MISSION PAUSED';
    overlayDesc.textContent = 'Press P or click Resume to continue defending the orbital core.';
    startBtn.textContent = 'Resume';
    overlay.classList.remove('hidden');
  } else if (state.status === 'gameover') {
    overlayTitle.textContent = 'CORE BREACHED';
    overlayDesc.textContent = `Final Score: ${state.score} (Wave ${state.wave}). Ready for another run?`;
    startBtn.textContent = 'Play Again';
    overlay.classList.remove('hidden');
  } else {
    overlay.classList.add('hidden');
  }
}

function render(): void {
  const { width, height, coreRadius, orbitRadius } = DEFAULT_CONFIG;
  const cx = width / 2;
  const cy = height / 2;

  ctx.clearRect(0, 0, width, height);

  // Orbit ring
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, orbitRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Core
  const coreGradient = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreRadius);
  coreGradient.addColorStop(0, '#bae6fd');
  coreGradient.addColorStop(1, '#0284c7');
  ctx.fillStyle = coreGradient;
  ctx.beginPath();
  ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
  ctx.fill();

  // Orbital turret
  const tx = cx + Math.cos(state.turretAngle) * orbitRadius;
  const ty = cy + Math.sin(state.turretAngle) * orbitRadius;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(state.turretAngle);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Projectiles
  ctx.fillStyle = '#7dd3fc';
  for (const p of state.projectiles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Asteroids
  for (const a of state.asteroids) {
    ctx.fillStyle = a.hp > 1 ? '#f59e0b' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

startBtn.addEventListener('click', () => {
  if (state.status === 'paused') {
    togglePause(state);
  } else {
    state = startGame(state, DEFAULT_CONFIG);
  }
  syncHud();
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;
  state.turretAngle = Math.atan2(my - DEFAULT_CONFIG.height / 2, mx - DEFAULT_CONFIG.width / 2);
});

canvas.addEventListener('mousedown', () => {
  mouseDown = true;
  fireProjectile(state, DEFAULT_CONFIG);
});

window.addEventListener('mouseup', () => {
  mouseDown = false;
});

window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'KeyP') {
    togglePause(state);
    syncHud();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

let lastTime = performance.now();
function loop(now: number): void {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  if (state.status === 'running') {
    if (keys.has('KeyA') || keys.has('ArrowLeft')) state.turretAngle -= 3.2 * dt;
    if (keys.has('KeyD') || keys.has('ArrowRight')) state.turretAngle += 3.2 * dt;
    if (keys.has('Space') || mouseDown) fireProjectile(state, DEFAULT_CONFIG);
    stepGame(state, dt, DEFAULT_CONFIG);
    syncHud();
  }

  render();
  requestAnimationFrame(loop);
}

syncHud();
requestAnimationFrame(loop);
