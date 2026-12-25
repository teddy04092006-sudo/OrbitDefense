export type GameStatus = 'idle' | 'running' | 'paused' | 'gameover';

export interface Vector2 {
  x: number;
  y: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface Asteroid {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  points: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface GameConfig {
  width: number;
  height: number;
  coreRadius: number;
  orbitRadius: number;
  initialHp: number;
}

export interface GameState {
  status: GameStatus;
  score: number;
  bestScore: number;
  wave: number;
  combo: number;
  hp: number;
  maxHp: number;
  turretAngle: number;
  fireCooldown: number;
  spawnTimer: number;
  elapsed: number;
  projectiles: Projectile[];
  asteroids: Asteroid[];
  particles: Particle[];
}
