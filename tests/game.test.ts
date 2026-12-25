import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONFIG,
  createInitialState,
  fireProjectile,
  spawnAsteroid,
  startGame,
  stepGame,
  togglePause,
} from '../src/engine/game.ts';

describe('OrbitDefense engine', () => {
  it('starts in idle and transitions to running/paused cleanly', () => {
    const idle = createInitialState();
    assert.equal(idle.status, 'idle');

    const running = startGame(idle);
    assert.equal(running.status, 'running');
    assert.equal(running.hp, DEFAULT_CONFIG.initialHp);

    togglePause(running);
    assert.equal(running.status, 'paused');

    togglePause(running);
    assert.equal(running.status, 'running');
  });

  it('respects fire cooldown and destroys asteroids on collision', () => {
    const state = startGame(createInitialState());
    state.turretAngle = 0;

    assert.equal(fireProjectile(state), true);
    assert.equal(fireProjectile(state), false);
    assert.equal(state.projectiles.length, 1);

    const target = spawnAsteroid(state, DEFAULT_CONFIG, 0);
    target.x = state.projectiles[0].x + 5;
    target.y = state.projectiles[0].y;
    target.hp = 1;
    target.points = 10;

    stepGame(state, 0.02, DEFAULT_CONFIG, false);
    assert.equal(state.asteroids.length, 0);
    assert.equal(state.projectiles.length, 0);
    assert.equal(state.score, 10);
  });

  it('reduces core HP and triggers gameover when asteroids hit the core', () => {
    const state = startGame(createInitialState());
    state.hp = 1;

    const a = spawnAsteroid(state, DEFAULT_CONFIG, 0);
    a.x = DEFAULT_CONFIG.width / 2;
    a.y = DEFAULT_CONFIG.height / 2;

    stepGame(state, 0.016, DEFAULT_CONFIG, false);
    assert.equal(state.hp, 0);
    assert.equal(state.status, 'gameover');
  });

  it('awards combo bonus on consecutive kills and resets combo on core hit', () => {
    const state = startGame(createInitialState());
    state.combo = 2;
    state.turretAngle = 0;
    fireProjectile(state);

    const target = spawnAsteroid(state, DEFAULT_CONFIG, 0);
    target.x = state.projectiles[0].x + 4;
    target.y = state.projectiles[0].y;
    target.hp = 1;
    target.points = 10;

    stepGame(state, 0.02, DEFAULT_CONFIG, false);
    assert.equal(state.combo, 3);
    assert.equal(state.score, 20); // 10 base + 10 combo bonus

    const hitter = spawnAsteroid(state, DEFAULT_CONFIG, 0);
    hitter.x = DEFAULT_CONFIG.width / 2;
    hitter.y = DEFAULT_CONFIG.height / 2;
    stepGame(state, 0.016, DEFAULT_CONFIG, false);
    assert.equal(state.combo, 0);
  });
});
