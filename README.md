# OrbitDefense

Orbital arcade defense game built with **TypeScript**, **Vite**, and **HTML5 Canvas**.

## Gameplay

Defend the central energy core by rotating your orbital turret and firing pulse bolts to intercept incoming asteroids across escalating waves.

- **Move Turret**: Mouse cursor or `A` / `D` / `←` / `→`
- **Fire Pulse**: Left Click or `Space`
- **Pause / Resume**: `P`

## Architecture

```mermaid
flowchart LR
  Input[Mouse & Keyboard] --> Main[src/main.ts Canvas Loop]
  Main --> Engine[src/engine/game.ts]
  Engine --> State[GameState: Projectiles, Asteroids, Particles]
  State --> Main
```

- `src/engine/types.ts` — Core entity and state interfaces (`GameState`, `Projectile`, `Asteroid`, `Particle`)
- `src/engine/game.ts` — Pure simulation step, collision detection, wave scaling, and cooldowns
- `src/main.ts` — `requestAnimationFrame` loop, HUD sync, and Canvas 2D rendering
- `tests/game.test.ts` — Unit tests for state transitions, projectile collisions, and core damage

## Local Development & Tests

```bash
npm install
npm run dev
npm run build
npm test
```
