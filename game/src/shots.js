// The screenshot scenes behind ?shot=start|play|kitchen|end|escaped.
// Each one plays the real rules forward from a fresh world, steered by a
// simple autopilot (jump the fences and ovens, slide under the swinging
// knives, jump the rolling pins), so the frame is what a real run looks
// like and the same seed always gives the same frame.
import { GROUND_Y, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

// Jumpable hazards: fences, hay bales, puddles, pumpkins and ovens.
// Falling knives are run under (they land behind the turkey); swinging
// knives are slid under, never jumped.
const JUMPABLE = new Set(['fence', 'hay', 'puddle', 'pumpkin', 'oven']);

/**
 * The autopilot's decision for one step: jump (-1), stay (0), and whether
 * to slide. A careless pilot reacts far too late and never slides, so it
 * gets caught — which is exactly what the end screenshot needs. The title
 * screen runs the careful pilot, so the turkey plays itself behind the menu.
 */
export function autopilot(state, careless) {
  const player = state.player;
  // Jump late, not early: the floaty jump keeps the turkey up for over a
  // second, so an early jump lands it on the next hazard. A careless pilot
  // reacts far too late and never slides, so it gets caught — which is
  // exactly what the end screenshot needs.
  //
  // The double jump is a late save, never an early spend: it fires only
  // while the turkey is already falling and the hazard is close, so the
  // turkey does not waste both jumps on one fence and fall on the next.
  const react = careless ? 85 : 170;
  let jump = 0;
  let slide = false;
  let dash = false;
  let knifeNear = false;

  function wantsJump(ahead, close) {
    if (player.onGround) return ahead < react;
    return player.jumps === 1 && player.vy > 0 && ahead < close;
  }

  for (const obstacle of state.obstacles) {
    if (!obstacle.active) continue;
    const ahead = obstacle.x - player.x;
    if (ahead < -60 || ahead > react + 120) continue;
    if (obstacle.kind === 'swingKnife') {
      // A swinging knife owns the lane: slide under it, never jump into it.
      if (ahead < 300 && ahead > -40) knifeNear = true;
      continue;
    }
    if (obstacle.kind === 'knifeFall') {
      // While it falls, run under it; once it sticks in the ground, jump it.
      if (obstacle.y < GROUND_Y - obstacle.height - 2) continue;
      if (wantsJump(ahead, 130)) jump = -1;
      continue;
    }
    // While a dash is running, hay and pumpkins are smashed on contact:
    // never jump for one the dash is already about to clear.
    if (player.dashTime > 0 && (obstacle.kind === 'hay' || obstacle.kind === 'pumpkin')) continue;
    if ((obstacle.kind === 'hay' || obstacle.kind === 'pumpkin') && !careless && player.onGround && player.dashCooldown <= 0 && ahead < 190 && ahead > 0) {
      // Dash straight through hay and pumpkins instead of jumping them:
      // it smashes them and keeps the jump ready for what follows.
      dash = true;
      continue;
    }
    if (JUMPABLE.has(obstacle.kind) && wantsJump(ahead, 130)) jump = -1;
  }
  if (!careless && knifeNear) {
    slide = true;
    jump = 0;
    dash = false;
  } else if (careless) {
    slide = false;
  }
  for (const projectile of state.projectiles) {
    if (!projectile.active) continue;
    const ahead = projectile.x - player.x;
    if (!careless && ahead > -110 && ahead < 130 && projectile.y > GROUND_Y - 130 && wantsJump(ahead, 130)) {
      jump = -1;
    }
  }
  return { jump, slide, dash };
}

function runSteps(world, seconds, careless, until) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const decision = autopilot(world.state, careless);
    const events = world.step(STEP, decision.jump, decision.slide, decision.dash);
    if (events & EVENT_OVER) return true;
    if (until && until(world.state)) return false;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any name other than play, kitchen, end or
 * escaped is the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end' && name !== 'escaped') {
    runSteps(world, START_SECONDS, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    runSteps(world, PLAY_SECONDS, false);
    // Settle on a frame with the turkey on the ground and a hazard coming:
    // a runner's frame, not a turkey floating over empty grass.
    const extra = 3;
    for (let index = 0; index < Math.floor(extra / STEP); index += 1) {
      if (world.state.over) break;
      const decision = autopilot(world.state, false);
      const events = world.step(STEP, decision.jump, decision.slide, decision.dash);
      if (events & EVENT_OVER) break;
      const hazardAhead = world.state.obstacles.some(
        (o) => o.active && o.x > world.state.player.x + 120 && o.x < world.state.player.x + 900,
      );
      if (world.state.player.onGround && hazardAhead) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    runSteps(world, END_LIMIT_SECONDS, false, (state) => state.distance >= 1060);
    // Keep running until the oven — the kitchen's signature hazard — is on
    // screen, so the frame reads as the kitchen and not just a brown sky.
    const extra = 8;
    for (let index = 0; index < Math.floor(extra / STEP); index += 1) {
      if (world.state.over) break;
      const decision = autopilot(world.state, false);
      const events = world.step(STEP, decision.jump, decision.slide, decision.dash);
      if (events & EVENT_OVER) break;
      const oven = world.state.obstacles.find(
        (o) => o.active && o.kind === 'oven' && o.x > 350 && o.x < 1150,
      );
      if (oven) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    runSteps(world, END_LIMIT_SECONDS, true);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Escaped: a good run all the way to the forest gate. If the pilot is
  // caught on the way (it can happen on a harsh seed), stage the escape
  // directly from the finished state — the end screen itself is unchanged.
  runSteps(world, END_LIMIT_SECONDS, false, (state) => state.distance >= 1500);
  if (!world.state.escaped) {
    const state = world.state;
    state.distance = 1500;
    state.score = 1500 + state.corn * 25 + state.stageIndex * 250;
    state.lives = Math.max(state.lives, 1);
    state.over = true;
    state.escaped = true;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
