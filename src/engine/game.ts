import type { Asteroid, GameConfig, GameState } from './types';

export const DEFAULT_CONFIG: GameConfig = {
  width: 760,
  height: 540,
  coreRadius: 28,
  orbitRadius: 68,
  initialHp: 5,
};

let nextEntityId = 1;

export function createInitialState(config: GameConfig = DEFAULT_CONFIG, bestScore = 0): GameState {
  return {
    status: 'idle',
    score: 0,
    bestScore,
    wave: 1,
    combo: 0,
    hp: config.initialHp,
    maxHp: config.initialHp,
    turretAngle: -Math.PI / 2,
    fireCooldown: 0,
    spawnTimer: 0.6,
    elapsed: 0,
    projectiles: [],
    asteroids: [],
    particles: [],
  };
}

export function startGame(state: GameState, config: GameConfig = DEFAULT_CONFIG): GameState {
  const best = Math.max(state.bestScore, state.score);
  const next = createInitialState(config, best);
  next.status = 'running';
  return next;
}

export function togglePause(state: GameState): void {
  if (state.status === 'running') {
    state.status = 'paused';
  } else if (state.status === 'paused') {
    state.status = 'running';
  }
}

export function fireProjectile(state: GameState, config: GameConfig = DEFAULT_CONFIG): boolean {
  if (state.status !== 'running' || state.fireCooldown > 0) {
    return false;
  }
  const cx = config.width / 2;
  const cy = config.height / 2;
  const speed = 480;
  const muzzle = config.orbitRadius + 10;

  state.projectiles.push({
    id: nextEntityId++,
    x: cx + Math.cos(state.turretAngle) * muzzle,
    y: cy + Math.sin(state.turretAngle) * muzzle,
    vx: Math.cos(state.turretAngle) * speed,
    vy: Math.sin(state.turretAngle) * speed,
    radius: 4,
  });
  state.fireCooldown = 0.16;
  return true;
}

export function spawnAsteroid(
  state: GameState,
  config: GameConfig = DEFAULT_CONFIG,
  angleOverride?: number
): Asteroid {
  const cx = config.width / 2;
  const cy = config.height / 2;
  const angle = angleOverride ?? Math.random() * Math.PI * 2;
  const spawnDist = Math.hypot(cx, cy) + 32;
  const x = cx + Math.cos(angle) * spawnDist;
  const y = cy + Math.sin(angle) * spawnDist;

  const isHeavy = state.wave >= 3 && Math.random() < 0.25;
  const speed = 58 + state.wave * 11 + Math.random() * 24;
  const dx = cx - x;
  const dy = cy - y;
  const dist = Math.hypot(dx, dy) || 1;

  const asteroid: Asteroid = {
    id: nextEntityId++,
    x,
    y,
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
    radius: isHeavy ? 20 : 13,
    hp: isHeavy ? 2 : 1,
    maxHp: isHeavy ? 2 : 1,
    points: isHeavy ? 25 : 10,
  };
  state.asteroids.push(asteroid);
  return asteroid;
}

function emitBurst(state: GameState, x: number, y: number, color: string, count = 8): void {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 40 + Math.random() * 90;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.45,
      maxLife: 0.45,
      color,
    });
  }
}

export function stepGame(
  state: GameState,
  dt: number,
  config: GameConfig = DEFAULT_CONFIG,
  autoSpawn = true
): void {
  if (state.status !== 'running') return;

  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  const cx = config.width / 2;
  const cy = config.height / 2;

  state.elapsed += clampedDt;
  state.wave = 1 + Math.floor(state.elapsed / 18);
  state.fireCooldown = Math.max(0, state.fireCooldown - clampedDt);

  if (autoSpawn) {
    state.spawnTimer -= clampedDt;
    if (state.spawnTimer <= 0) {
      spawnAsteroid(state, config);
      state.spawnTimer = Math.max(0.32, 1.35 - state.wave * 0.11);
    }
  }

  for (const p of state.projectiles) {
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
  }

  for (const a of state.asteroids) {
    a.x += a.vx * clampedDt;
    a.y += a.vy * clampedDt;
  }

  for (const pt of state.particles) {
    pt.x += pt.vx * clampedDt;
    pt.y += pt.vy * clampedDt;
    pt.life -= clampedDt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  const removedProjectiles = new Set<number>();
  const removedAsteroids = new Set<number>();

  // Projectile vs Asteroid collisions
  for (const p of state.projectiles) {
    if (p.x < -20 || p.x > config.width + 20 || p.y < -20 || p.y > config.height + 20) {
      removedProjectiles.add(p.id);
      continue;
    }
    for (const a of state.asteroids) {
      if (removedAsteroids.has(a.id)) continue;
      const dist = Math.hypot(p.x - a.x, p.y - a.y);
      if (dist <= p.radius + a.radius) {
        removedProjectiles.add(p.id);
        a.hp -= 1;
        if (a.hp <= 0) {
          removedAsteroids.add(a.id);
          state.combo += 1;
          const comboBonus = Math.min(state.combo - 1, 5) * 5;
          state.score += a.points + comboBonus;
          state.bestScore = Math.max(state.bestScore, state.score);
          emitBurst(state, a.x, a.y, '#38bdf8', 10);
        } else {
          emitBurst(state, p.x, p.y, '#f59e0b', 4);
        }
        break;
      }
    }
  }

  // Asteroid vs Core collisions
  for (const a of state.asteroids) {
    if (removedAsteroids.has(a.id)) continue;
    const distToCore = Math.hypot(a.x - cx, a.y - cy);
    if (distToCore <= config.coreRadius + a.radius) {
      removedAsteroids.add(a.id);
      state.combo = 0;
      state.hp = Math.max(0, state.hp - 1);
      emitBurst(state, a.x, a.y, '#f43f5e', 12);
      if (state.hp === 0) {
        state.status = 'gameover';
      }
    }
  }

  state.projectiles = state.projectiles.filter((p) => !removedProjectiles.has(p.id));
  state.asteroids = state.asteroids.filter((a) => !removedAsteroids.has(a.id));
}
