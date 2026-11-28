// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the hazard pattern. ?shot=start|play|kitchen|end|escaped
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_CORN, EVENT_HIT, EVENT_OVER, EVENT_SMASH, EVENT_STAGE } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_DASH,
  ACTION_JUMP,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilot, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.startMusic();
    audio.gobble();
    announce('Playing. 3 lives. Run for the forest gate!');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.stopMusic();
    if (world.state.escaped) {
      audio.fanfare();
      announce(`Escaped! Score ${world.state.score}. Best ${Math.max(best, world.state.score)}.`);
    } else {
      audio.caughtSting();
      announce(`Caught. Score ${world.state.score}. Best ${Math.max(best, world.state.score)}.`);
    }
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Playing.');
    }
  }

  function step(now) {
    const frame = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE) {
      // The turkey plays itself behind the title — the careful autopilot.
      const demo = autopilot(world.state, false);
      world.step(STEP, demo.jump, demo.slide, false);
      if (world.state.over) world.reset();
    } else if (screen === SCREEN_PLAY) {
      accumulator += frame;
      const jumping = actions & ACTION_JUMP;
      const dashing = actions & ACTION_DASH;
      if (jumping) audio.flap();
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, jumping ? -1 : 0, input.sliding(), dashing);
        if (events & EVENT_CORN) audio.pickup();
        if (events & EVENT_SMASH) audio.smash();
        if (events & EVENT_STAGE) {
          audio.jingle();
          announce(`${world.state.message} — it gets harder from here.`);
        }
        if (events & EVENT_HIT) {
          audio.thud();
          announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
        }
        if (events & EVENT_OVER) {
          endGame();
          break;
        }
        // One jump press is one jump: clear it after the first step eats it.
        if (jumping) break;
      }
      // A jump pressed between steps still jumps on the next frame.
      if (jumping && screen === SCREEN_PLAY && world.state.player.onGround) {
        world.step(STEP, -1, input.sliding(), false);
      }
    }
    renderer.draw(world.state, screen, best);
    requestAnimationFrame(step);
  }

  // A click on the title or end screen starts the game; a click mid-run jumps.
  canvas.addEventListener('pointerdown', () => {
    audio.unlock();
  });
  requestAnimationFrame(step);
}

if (shot) runShot(shot);
else runGame();
