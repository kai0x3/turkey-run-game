// The world: the turkey, the farmer, the hazards and the run itself.
// One job: hold the whole game state and advance it one fixed step at a time.
//
// Events are bit flags the loop reads after each step.
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_CORN = 4;
export const EVENT_STAGE = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_SMASH = 32;

import {
  FARMER,
  GOAL_METRES,
  GROUND_Y,
  LIVES,
  PLAYER,
  PX_PER_METRE,
  RUN,
  STAGES,
  TURKEY_X,
} from './config.js';

const MIN_GAP_PX = 300;
const SPAWN_AHEAD_PX = 2000;
const CORN_ARC = 3;

function stageIndexAt(metres) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (metres >= STAGES[i].from) return i;
  }
  return 0;
}

function obstacleSize(kind) {
  switch (kind) {
    case 'fence': return { width: 26, height: 78 };
    case 'hay': return { width: 56, height: 58 };
    case 'puddle': return { width: 96, height: 14 };
    case 'pumpkin': return { width: 48, height: 48 };
    case 'oven': return { width: 100, height: 112 };
    case 'knifeFall': return { width: 30, height: 64 };
    case 'swingKnife': return { width: 34, height: 150 };
    default: return { width: 40, height: 40 };
  }
}

export function createWorld(random) {
  let state;

  function makeObstacle(kind, x) {
    const size = obstacleSize(kind);
    const obstacle = {
      kind,
      x,
      y: GROUND_Y - size.height,
      width: size.width,
      height: size.height,
      active: true,
      // Falling knives start above the screen and drop when the turkey nears.
      vy: 0,
      falling: false,
      // Swinging knives pivot from the barn beam; phase keeps them in sync.
      swing: random.range(0, Math.PI * 2),
      // Rolling pumpkins trundle toward the turkey.
      vx: 0,
      roll: 0,
      hit: false,
    };
    if (kind === 'knifeFall') {
      obstacle.y = -80;
      obstacle.vy = 0;
    }
    if (kind === 'pumpkin') obstacle.vx = 120;
    return obstacle;
  }

  function makeCorn(x, y) {
    return { x, y, width: 30, height: 40, active: true, bob: random.range(0, Math.PI * 2) };
  }

  function spawnCornArc(x, baseY) {
    for (let i = 0; i < CORN_ARC; i += 1) {
      const cx = x + i * 44;
      const cy = baseY - 70 - Math.sin((i / (CORN_ARC - 1)) * Math.PI) * 46;
      state.cornPicks.push(makeCorn(cx, cy));
    }
  }

  function spawnPattern() {
    const stage = STAGES[state.stageIndex];
    const kinds = stage.hazards;
    const kind = random.pick(kinds);
    // spawnX is a world coordinate; the obstacle enters at its screen
    // position, just past the right edge, so it reaches the turkey on
    // schedule instead of a whole stage late. spawnX itself advances by the
    // gap from its own value — never from the screen position.
    const screenX = state.spawnX - state.distance * PX_PER_METRE;
    state.obstacles.push(makeObstacle(kind, screenX));
    // A corn arc sometimes floats just past a hazard, rewarding a clean jump.
    if (random.chance(0.55)) spawnCornArc(screenX + 130, GROUND_Y);
    // The gap to the next hazard tightens as the run goes on.
    const tightness = Math.min(1, state.distance / GOAL_METRES);
    const gap = random.range(430, 640) - tightness * 110;
    state.spawnX = state.spawnX + Math.max(MIN_GAP_PX, gap);
  }

  function reset() {
    state = {
      time: 0,
      distance: 0,
      score: 0,
      corn: 0,
      lives: LIVES,
      stageIndex: 0,
      speed: RUN.baseSpeed,
      player: {
        x: TURKEY_X,
        y: GROUND_Y - PLAYER.height,
        vy: 0,
        onGround: true,
        jumps: 0,
        sliding: false,
        dashTime: 0,
        dashCooldown: 0,
        invulnerable: 0,
        runCycle: 0,
      },
      farmer: {
        gap: FARMER.startGap,
        throwTimer: random.range(FARMER.throwEveryMin, FARMER.throwEveryMax),
        runCycle: 0,
        throwing: 0,
      },
      obstacles: [],
      cornPicks: [],
      projectiles: [],
      particles: [],
      leaves: [],
      shake: 0,
      flash: 0,
      spawnX: 900,
      over: false,
      escaped: false,
      stageBanner: 0,
      message: '',
    };
    // A few drifting leaves for the title screen's backdrop.
    for (let i = 0; i < 24; i += 1) {
      state.leaves.push({
        x: random.range(0, 1280),
        y: random.range(0, 500),
        vy: random.range(14, 42),
        sway: random.range(0, Math.PI * 2),
        size: random.range(6, 12),
        colour: random.pick([0, 1, 2]),
      });
    }
  }

  function addParticles(x, y, count, colour) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: random.range(-120, 120),
        vy: random.range(-220, -40),
        life: random.range(0.3, 0.7),
        maxLife: 0.7,
        size: random.range(3, 7),
        colour,
      });
    }
  }

  function stumble(events, obstacle, puddle) {
    const player = state.player;
    if (player.invulnerable > 0) return events;
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerableTime;
    state.farmer.gap = Math.max(0, state.farmer.gap - (puddle ? FARMER.puddleGain : FARMER.stumbleGain));
    state.shake = 0.35;
    state.flash = 0.25;
    state.speed = Math.max(240, state.speed * (puddle ? 0.8 : 0.62));
    addParticles(player.x + 32, GROUND_Y - 10, 10, '#d9a05b');
    if (state.lives <= 0 || state.farmer.gap <= 0) {
      state.over = true;
      state.escaped = false;
      return events | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function step(dt, move, wantSlide, wantDash) {
    if (state.over) return 0;
    let events = 0;
    const player = state.player;
    state.time += dt;

    // Speed grows with the stage, and the dash adds a burst on top.
    const targetSpeed = Math.min(
      RUN.maxSpeed,
      RUN.baseSpeed + RUN.speedPerStage * state.stageIndex,
    );
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.8);

    if (wantDash && player.dashCooldown <= 0 && player.onGround) {
      player.dashTime = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
    }
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    const dashing = player.dashTime > 0;
    if (dashing) player.dashTime -= dt;

    const speed = dashing ? PLAYER.dashSpeed : state.speed;
    const scroll = speed * dt;
    state.distance += scroll / PX_PER_METRE;
    state.score = Math.floor(state.distance) + state.corn * 25 + state.stageIndex * 250;

    // The farmer gains on every stumble and slowly loses ground to a clean run.
    if (state.farmer.gap < FARMER.maxGap) {
      state.farmer.gap = Math.min(FARMER.maxGap, state.farmer.gap + FARMER.recoverPerSecond * dt);
    }
    state.farmer.runCycle += dt * (6 + state.speed / 90);
    if (state.farmer.throwing > 0) state.farmer.throwing -= dt;

    // Stage changes: banner, jingle, new hazards, faster pace.
    const nextStage = stageIndexAt(state.distance);
    if (nextStage !== state.stageIndex) {
      state.stageIndex = nextStage;
      state.stageBanner = 2.4;
      state.message = STAGES[nextStage].name;
      events |= EVENT_STAGE;
    }
    if (state.stageBanner > 0) state.stageBanner -= dt;

    // The turkey's own motion: jump (twice — a double jump in the air),
    // gravity, slide, run cycle.
    player.sliding = wantSlide && player.onGround;
    if (move !== 0) {
      if (player.onGround) {
        player.vy = PLAYER.jumpVelocity;
        player.onGround = false;
        player.sliding = false;
        player.jumps = 1;
      } else if (player.jumps < 2) {
        // A second jump mid-air: the escape hatch for clustered hazards.
        player.vy = PLAYER.doubleJumpVelocity;
        player.jumps = 2;
        player.sliding = false;
      }
    }
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= GROUND_Y - PLAYER.height) {
      player.y = GROUND_Y - PLAYER.height;
      player.vy = 0;
      player.onGround = true;
      player.jumps = 0;
    }
    player.runCycle += dt * (7 + speed / 70);
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.flash > 0) state.flash -= dt;

    // Spawn hazards ahead of the screen as the run scrolls on.
    const aheadPx = TURKEY_X + SPAWN_AHEAD_PX;
    while (state.spawnX < state.distance * PX_PER_METRE + aheadPx) spawnPattern();

    // Move everything left with the scroll; drop what has passed.
    const moveLeft = (entity, extra = 0) => {
      entity.x -= scroll + extra * dt;
    };
    for (const obstacle of state.obstacles) {
      if (!obstacle.active) continue;
      moveLeft(obstacle, obstacle.kind === 'pumpkin' ? obstacle.vx : 0);
      if (obstacle.kind === 'pumpkin') obstacle.roll += dt * 9;
      if (obstacle.kind === 'swingKnife') obstacle.swing += dt * 2.2;
      if (obstacle.kind === 'knifeFall') {
        // It starts falling while still well ahead, so it sticks in the
        // ground just in front of the turkey — a hazard to jump, with the
        // shadow and the "!" giving the warning first.
        const triggerX = player.x + 320;
        if (!obstacle.falling && obstacle.x < triggerX) obstacle.falling = true;
        if (obstacle.falling) {
          obstacle.vy += 4200 * dt;
          obstacle.y += obstacle.vy * dt;
          if (obstacle.y > GROUND_Y - obstacle.height) {
            obstacle.y = GROUND_Y - obstacle.height;
            obstacle.vy = 0;
          }
        }
      }
      if (obstacle.x + obstacle.width < -80) obstacle.active = false;
    }
    for (const pick of state.cornPicks) {
      if (!pick.active) continue;
      moveLeft(pick);
      pick.bob += dt * 5;
      if (pick.x < -60) pick.active = false;
    }
    for (const projectile of state.projectiles) {
      if (!projectile.active) continue;
      // The pin flies flat and fast toward the turkey, spinning: it stays at
      // chest height, so the turkey jumps it or slides under it.
      projectile.x += projectile.vx * dt - scroll;
      projectile.spin += dt * 10;
      if (projectile.x > 1340 || projectile.x < -60) projectile.active = false;
    }

    // The farmer only hurls a rolling pin when he is losing ground (barn and
    // kitchen): the pin starts at his hands, well behind the turkey, so the
    // player has time to jump it.
    if (state.stageIndex >= 1 && state.farmer.gap >= 290) {
      state.farmer.throwTimer -= dt;
      if (state.farmer.throwTimer <= 0) {
        state.farmer.throwTimer = random.range(FARMER.throwEveryMin, FARMER.throwEveryMax);
        state.farmer.throwing = 0.5;
        const farmerX = Math.min(player.x - state.farmer.gap + 170, player.x - 40);
        state.projectiles.push({
          kind: 'rollingPin',
          x: farmerX + 40,
          y: GROUND_Y - 60,
          vx: 720,
          vy: 0,
          spin: 0,
          width: 54,
          height: 16,
          active: true,
        });
      }
    }

    // Corn: a feather-light bob, a chirp and a little pushback on the farmer.
    const turkeyBox = {
      x: player.x + 6,
      y: player.y + (player.sliding ? PLAYER.height - PLAYER.slideHeight : 0),
      width: PLAYER.width - 12,
      height: player.sliding ? PLAYER.slideHeight : PLAYER.height,
    };
    for (const pick of state.cornPicks) {
      if (!pick.active) continue;
      const box = { x: pick.x, y: pick.y + Math.sin(pick.bob) * 4, width: pick.width, height: pick.height };
      if (boxesOverlap(turkeyBox, box)) {
        pick.active = false;
        state.corn += 1;
        state.farmer.gap = Math.min(FARMER.maxGap, state.farmer.gap + FARMER.cornPushback);
        addParticles(pick.x + 15, pick.y + 20, 6, '#f4d03f');
        events |= EVENT_CORN;
      }
    }

    // Hazards: a hit costs a heart and the farmer lunges closer. A dash
    // smashes hay bales and pumpkins instead of being stopped by them.
    for (const obstacle of state.obstacles) {
      if (!obstacle.active || obstacle.hit) continue;
      let box;
      if (obstacle.kind === 'swingKnife') {
        // The blade hangs at head height: slide under it, jump it, or get hit.
        const swing = Math.sin(obstacle.swing) * 26;
        box = {
          x: obstacle.x + swing - 8,
          y: GROUND_Y - 132,
          width: 16,
          height: 78,
        };
      } else if (obstacle.kind === 'knifeFall') {
        if (!obstacle.falling || obstacle.y < -40) continue;
        box = { x: obstacle.x, y: obstacle.y, width: obstacle.width, height: obstacle.height };
      } else {
        box = { x: obstacle.x, y: obstacle.y, width: obstacle.width, height: obstacle.height };
      }
      if (!boxesOverlap(turkeyBox, box)) continue;
      if (dashing && (obstacle.kind === 'hay' || obstacle.kind === 'pumpkin')) {
        obstacle.active = false;
        addParticles(obstacle.x + obstacle.width / 2, GROUND_Y - 30, 14, '#e67e22');
        events |= EVENT_SMASH;
        continue;
      }
      if (obstacle.kind === 'puddle') {
        // A puddle only slows the turkey down; it costs no heart.
        obstacle.hit = true;
        state.farmer.gap = Math.max(0, state.farmer.gap - FARMER.puddleGain);
        state.speed = Math.max(240, state.speed * 0.8);
        addParticles(player.x + 32, GROUND_Y - 6, 8, '#7fb3d5');
        continue;
      }
      obstacle.hit = true;
      events |= stumble(events, obstacle, false);
      if (state.over) break;
    }

    // Rolling pins from the farmer.
    for (const projectile of state.projectiles) {
      if (!projectile.active) continue;
      const box = { x: projectile.x, y: projectile.y, width: projectile.width, height: projectile.height };
      if (boxesOverlap(turkeyBox, box)) {
        projectile.active = false;
        events |= stumble(events, projectile, false);
        if (state.over) break;
      }
    }

    // Leaves drift; dust puffs trail the turkey's feet.
    for (const leaf of state.leaves) {
      leaf.y += leaf.vy * dt;
      leaf.sway += dt * 1.5;
      leaf.x += Math.sin(leaf.sway) * 24 * dt - scroll * 0.12;
      if (leaf.y > 640) {
        leaf.y = -12;
        leaf.x = random.range(0, 1280);
      }
      if (leaf.x < -20) leaf.x = 1300;
    }
    // The puff chance uses the seeded generator, never Math.random: the run
    // must stay deterministic for a seed, so a screenshot stages the same
    // every time.
    if (player.onGround && random.chance(0.35)) {
      state.particles.push({
        x: player.x + 10,
        y: GROUND_Y - 4,
        vx: random.range(-40, -10),
        vy: random.range(-50, -10),
        life: 0.4,
        maxLife: 0.4,
        size: random.range(3, 6),
        colour: '#c98a3a',
      });
    }
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 300 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    // The forest gate: reaching it means the turkey got away.
    if (!state.over && state.distance >= GOAL_METRES) {
      state.over = true;
      state.escaped = true;
      return events | EVENT_OVER | EVENT_ESCAPED;
    }
    return events;
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  reset();

  return {
    get state() {
      return state;
    },
    reset,
    step,
    stageIndexAt,
    boxesOverlap,
  };
}
