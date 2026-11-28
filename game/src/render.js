// The renderer: everything the player sees, drawn on one canvas.
// One job: paint the world state, the HUD and the menus — no game logic.
//
// The turkey, the farmer, the farm, the barn and the kitchen are all drawn
// shapes in a warm autumn palette; there are no image files to load.

import { GOAL_METRES, GROUND_Y, PALETTE, PLAYER, PX_PER_METRE, STAGES, TURKEY_X, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LEAF_COLOURS = [PALETTE.leafA, PALETTE.leafB, PALETTE.leafC];

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function rr(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function text(string, x, y, size, colour, align = 'left', weight = '700') {
    ctx.fillStyle = colour;
    ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(string, x, y);
  }

  function drawSky(state) {
    const stage = STAGES[state.stageIndex];
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    // Low autumn sun.
    ctx.fillStyle = stage.sun;
    ellipse(1050, 130, 62, 62);
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ellipse(1050, 130, 86, 86);
    // Lazy clouds drifting with the run, wrapping around the screen.
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    const cloudA = (((300 - state.distance * 3) % 1400) + 1400) % 1400 - 60;
    const cloudB = (((900 - state.distance * 2) % 1400) + 1400) % 1400 - 60;
    ellipse(cloudA, 90, 70, 20);
    ellipse(cloudB, 150, 90, 24);
  }

  function drawHills(state) {
    const stage = STAGES[state.stageIndex];
    const offset = (state.distance * 6) % 1280;
    ctx.fillStyle = stage.hillFar;
    for (let i = -1; i < 3; i += 1) {
      const x = i * 640 - offset * 0.5 + 320;
      ctx.beginPath();
      ctx.moveTo(x - 320, GROUND_Y);
      ctx.quadraticCurveTo(x, GROUND_Y - 170, x + 320, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = stage.hill;
    for (let i = -1; i < 3; i += 1) {
      const x = i * 520 - offset + 260;
      ctx.beginPath();
      ctx.moveTo(x - 260, GROUND_Y);
      ctx.quadraticCurveTo(x, GROUND_Y - 110, x + 260, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    // A fence line and a pumpkin patch on the far hill.
    ctx.fillStyle = stage.accent;
    for (let x = -offset % 90; x < VIEW.width; x += 90) {
      ctx.fillRect(x, GROUND_Y - 34, 6, 34);
    }
    ctx.fillRect(0, GROUND_Y - 34, VIEW.width, 5);
  }

  function drawBarnBackdrop(state) {
    if (state.stageIndex === 0) return;
    // The barn's timber frame and hanging lanterns, or the kitchen's tiles.
    if (state.stageIndex === 1) {
      ctx.fillStyle = 'rgba(63, 36, 16, 0.55)';
      ctx.fillRect(0, 0, VIEW.width, 120);
      ctx.fillStyle = '#3f2410';
      for (let x = 40; x < VIEW.width; x += 180) {
        ctx.fillRect(x, 0, 26, 120);
      }
      ctx.fillStyle = '#ffd98a';
      for (let x = 130; x < VIEW.width; x += 360) {
        ellipse(x, 108, 12, 16);
      }
    } else {
      ctx.fillStyle = 'rgba(51, 32, 31, 0.5)';
      ctx.fillRect(0, 0, VIEW.width, 90);
      ctx.fillStyle = '#96603c';
      for (let x = 0; x < VIEW.width; x += 64) {
        ctx.fillRect(x, 84, 64, 6);
      }
      // A kitchen window with the farm outside: sunset sky, a hill and a pine.
      ctx.fillStyle = '#2b1a0e';
      rr(90, 130, 190, 150, 10);
      ctx.fill();
      ctx.fillStyle = '#f7b733';
      rr(100, 140, 170, 130, 8);
      ctx.fill();
      ctx.fillStyle = '#7a4a12';
      ellipse(185, 250, 70, 18);
      ctx.fillStyle = '#2e5a33';
      ctx.beginPath();
      ctx.moveTo(185, 168);
      ctx.lineTo(158, 232);
      ctx.lineTo(212, 232);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(185, 150);
      ctx.lineTo(165, 200);
      ctx.lineTo(205, 200);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawGround(state) {
    const stage = STAGES[state.stageIndex];
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = stage.groundTop;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
    // Scuffed dirt and grass tufts scrolling past.
    const offset = (state.distance * 25) % 90;
    ctx.fillStyle = stage.accent;
    for (let x = -offset; x < VIEW.width; x += 90) {
      ctx.fillRect(x + 20, GROUND_Y + 46, 34, 6);
      ctx.fillRect(x + 58, GROUND_Y + 84, 22, 5);
    }
    ctx.strokeStyle = stage.accent;
    ctx.lineWidth = 3;
    for (let x = -offset; x < VIEW.width; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 18);
      ctx.lineTo(x + 8, GROUND_Y + 4);
      ctx.moveTo(x + 8, GROUND_Y + 18);
      ctx.lineTo(x + 16, GROUND_Y + 6);
      ctx.stroke();
    }
  }

  function drawLeaves(state) {
    for (const leaf of state.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(Math.sin(leaf.sway) * 0.7);
      ctx.fillStyle = LEAF_COLOURS[leaf.colour];
      ellipse(0, 0, leaf.size, leaf.size * 0.55);
      ctx.restore();
    }
  }

  function drawCorn(pick) {
    const bob = Math.sin(pick.bob) * 4;
    ctx.save();
    ctx.translate(pick.x + 15, pick.y + 20 + bob);
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-14, 8);
    ctx.quadraticCurveTo(-20, 22, -8, 18);
    ctx.quadraticCurveTo(-4, 10, -2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    rr(-9, -18, 18, 34, 9);
    ctx.fill();
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 1.5;
    for (let y = -12; y < 12; y += 7) {
      ctx.beginPath();
      ctx.moveTo(-7, y);
      ctx.lineTo(7, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFence(obstacle) {
    ctx.fillStyle = '#7a4a12';
    ctx.fillRect(obstacle.x, obstacle.y, 6, obstacle.height);
    ctx.fillRect(obstacle.x + obstacle.width - 6, obstacle.y, 6, obstacle.height);
    ctx.fillStyle = '#a8651f';
    ctx.fillRect(obstacle.x - 4, obstacle.y + 8, obstacle.width + 8, 10);
    ctx.fillRect(obstacle.x - 4, obstacle.y + 34, obstacle.width + 8, 10);
    ctx.fillStyle = '#fff8ec';
    ctx.font = '700 13px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KEEP OUT', obstacle.x + obstacle.width / 2, obstacle.y - 8);
  }

  function drawHay(obstacle) {
    ctx.fillStyle = '#d9a441';
    ellipse(obstacle.x + 28, obstacle.y + 30, 30, 28);
    ctx.fillStyle = '#c98a3a';
    ellipse(obstacle.x + 28, obstacle.y + 30, 22, 20);
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(obstacle.x + 28, obstacle.y + 30, 24, 0.4, Math.PI - 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(obstacle.x + 28, obstacle.y + 30, 16, 0.4, Math.PI - 0.4);
    ctx.stroke();
  }

  function drawPuddle(obstacle) {
    ctx.fillStyle = '#7fb3d5';
    ellipse(obstacle.x + 48, obstacle.y + 7, 48, 8);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.7)';
    ellipse(obstacle.x + 30, obstacle.y + 5, 18, 3);
  }

  function drawPumpkin(obstacle) {
    ctx.save();
    ctx.translate(obstacle.x + 24, obstacle.y + 26);
    ctx.rotate(obstacle.roll);
    ctx.fillStyle = PALETTE.pumpkin;
    ellipse(0, 0, 24, 22);
    ctx.fillStyle = '#d35400';
    ellipse(-8, 0, 6, 20);
    ellipse(8, 0, 6, 20);
    ctx.fillStyle = PALETTE.pumpkinStem;
    ctx.fillRect(-3, -26, 6, 8);
    ctx.restore();
    // A grumpy carved face, because it is rolling at a turkey.
    ctx.fillStyle = '#2b1a0e';
    ctx.beginPath();
    ctx.moveTo(obstacle.x + 12, obstacle.y + 18);
    ctx.lineTo(obstacle.x + 20, obstacle.y + 24);
    ctx.lineTo(obstacle.x + 12, obstacle.y + 24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(obstacle.x + 36, obstacle.y + 18);
    ctx.lineTo(obstacle.x + 28, obstacle.y + 24);
    ctx.lineTo(obstacle.x + 36, obstacle.y + 24);
    ctx.closePath();
    ctx.fill();
  }

  function drawOven(obstacle) {
    ctx.fillStyle = PALETTE.ovenBody;
    rr(obstacle.x, obstacle.y, obstacle.width, obstacle.height, 8);
    ctx.fill();
    ctx.fillStyle = '#222222';
    rr(obstacle.x + 12, obstacle.y + 34, obstacle.width - 24, 62, 6);
    ctx.fill();
    // The glow of the dinner that awaits inside.
    ctx.fillStyle = PALETTE.ovenGlow;
    rr(obstacle.x + 20, obstacle.y + 44, obstacle.width - 40, 42, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 15px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', obstacle.x + obstacle.width / 2, obstacle.y + 72);
    ctx.fillStyle = '#d5d8dc';
    ctx.fillRect(obstacle.x + 14, obstacle.y + 10, obstacle.width - 28, 8);
    ctx.fillStyle = '#c0392b';
    ellipse(obstacle.x + obstacle.width / 2, obstacle.y + 14, 5, 5);
    // Heat shimmer lines above the oven.
    ctx.strokeStyle = 'rgba(255, 123, 36, 0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const x = obstacle.x + 24 + i * 34;
      ctx.beginPath();
      ctx.moveTo(x, obstacle.y - 6);
      ctx.quadraticCurveTo(x + 8, obstacle.y - 20, x, obstacle.y - 34);
      ctx.stroke();
    }
  }

  function drawKnifeFall(obstacle) {
    if (obstacle.y < -40) {
      // The shadow on the floor warns where it will land.
      ctx.fillStyle = 'rgba(43, 26, 14, 0.35)';
      ellipse(obstacle.x + 15, GROUND_Y + 4, 26, 6);
      ctx.fillStyle = '#c0392b';
      ctx.font = '700 15px Trebuchet MS, Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', obstacle.x + 15, GROUND_Y - 14);
      return;
    }
    ctx.save();
    ctx.translate(obstacle.x + 15, obstacle.y + 32);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-7, -32);
    ctx.lineTo(7, -32);
    ctx.lineTo(0, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    rr(-6, 14, 12, 18, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawSwingKnife(obstacle) {
    const swing = Math.sin(obstacle.swing) * 26;
    const pivotX = obstacle.x + 17;
    ctx.strokeStyle = '#3f2410';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX, 96);
    ctx.lineTo(pivotX + swing, GROUND_Y - 132 + 8);
    ctx.stroke();
    ctx.save();
    ctx.translate(pivotX + swing, GROUND_Y - 100);
    ctx.rotate(Math.sin(obstacle.swing) * 0.35);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(8, -34);
    ctx.lineTo(0, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    rr(-6, 16, 12, 18, 4);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#c0392b';
    ctx.font = '700 13px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DUCK!', pivotX + swing, GROUND_Y - 150);
  }

  function drawRollingPin(projectile) {
    ctx.save();
    ctx.translate(projectile.x + 27, projectile.y + 8);
    ctx.rotate(projectile.spin);
    ctx.fillStyle = '#d9a05b';
    rr(-27, -8, 54, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-32, -5, 6, 10);
    ctx.fillRect(26, -5, 6, 10);
    ctx.restore();
  }

  function drawTurkey(state, x, y, scale, running) {
    const player = state.player;
    const cycle = running ? player.runCycle : state.time * 2;
    const bob = running && player.onGround ? Math.sin(cycle * 2) * 3 : 0;
    const sliding = running && player.sliding;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale, scale);
    if (sliding) ctx.scale(1.25, 0.62);
    // Fanned tail feathers.
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.38);
      ctx.fillStyle = i === 0 ? PALETTE.turkeyFeatherTip : PALETTE.turkeyFeather;
      ellipse(-26, -16, 9, 24);
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(-26, -30, 5, 8);
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(0, 0, 30, 24);
    ctx.fillStyle = PALETTE.turkeyBelly;
    ellipse(6, 6, 20, 15);
    // Wing, flapping a little as it runs.
    const flap = running ? Math.sin(cycle * 2) * 0.25 : 0.1;
    ctx.save();
    ctx.translate(-4, -4);
    ctx.rotate(-0.4 + flap);
    ctx.fillStyle = '#6e4420';
    ellipse(-8, 0, 16, 9);
    ctx.restore();
    // Head and neck.
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(24, -30, 11, 13);
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(18, -26, 10, 16);
    // Beak, wattle and a very determined eye.
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(32, -32);
    ctx.lineTo(46, -28);
    ctx.lineTo(32, -25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(28, -18, 4, 7);
    ctx.fillStyle = '#2b1a0e';
    ellipse(27, -33, 2.5, 2.5);
    ctx.fillStyle = '#fff8ec';
    ellipse(28, -34, 1, 1);
    // Legs: two scrambling feet while running.
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (running && player.onGround) {
      const step = Math.sin(cycle * 2) * 10;
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-8 + step, 30);
      ctx.moveTo(8, 20);
      ctx.lineTo(8 - step, 30);
      ctx.stroke();
    } else if (!player.onGround) {
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-14, 30);
      ctx.moveTo(8, 20);
      ctx.lineTo(14, 28);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-8, 30);
      ctx.moveTo(8, 20);
      ctx.lineTo(8, 30);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFarmer(state) {
    const farmer = state.farmer;
    const player = state.player;
    // The farmer renders 170 px ahead of his gap so he stays on screen, but
    // never past the turkey's tail: he chases from behind, always.
    const x = Math.min(player.x - farmer.gap + 170, player.x - 40);
    if (x < -90) return;
    const cycle = farmer.runCycle;
    const bob = Math.sin(cycle * 2) * 3;
    ctx.save();
    ctx.translate(x, GROUND_Y + bob);
    // Legs pumping.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const step = Math.sin(cycle * 2) * 14;
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + step, 0);
    ctx.moveTo(6, -52);
    ctx.lineTo(6 - step, 0);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    rr(-16, -92, 32, 46, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(-18, -118, 36, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#f4d03f';
    ctx.fillRect(-4, -92, 8, 8);
    // Reaching arms, one holding a pitchfork.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(10, -108);
    ctx.lineTo(34 + Math.sin(cycle) * 4, -96);
    ctx.moveTo(-10, -108);
    ctx.lineTo(-30, -88);
    ctx.stroke();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-30, -88);
    ctx.lineTo(-44, -138);
    ctx.stroke();
    ctx.strokeStyle = '#d5d8dc';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-44 + i * 6, -138);
      ctx.lineTo(-44 + i * 6, -156);
      ctx.stroke();
    }
    // Head, hat and a moustache that means business.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(0, -132, 13, 14);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(0, -142, 16, 6);
    ctx.fillRect(-12, -158, 24, 12);
    ctx.fillStyle = '#2b1a0e';
    ctx.beginPath();
    ctx.moveTo(-8, -128);
    ctx.quadraticCurveTo(0, -122, 8, -128);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2b1a0e';
    ctx.stroke();
    ctx.fillStyle = '#2b1a0e';
    ellipse(5, -136, 2, 2);
    ctx.restore();
    // "He's gaining!" warning when the farmer is close.
    if (farmer.gap < 120 && !state.over) {
      ctx.fillStyle = '#c0392b';
      text('HE IS RIGHT BEHIND YOU!', x + 20, GROUND_Y - 190, 20, '#c0392b', 'left');
    }
  }

  function drawForestGate(state) {
    // The finish line: a wooden gate and the pine forest beyond. It scrolls
    // in from the right during the last stretch of the run.
    const gateX = TURKEY_X + (GOAL_METRES - state.distance) * PX_PER_METRE;
    if (gateX < -200 || gateX > 1500) return;
    ctx.fillStyle = '#2e5a33';
    for (let i = 0; i < 5; i += 1) {
      const tx = gateX + 90 + i * 46;
      ctx.beginPath();
      ctx.moveTo(tx, GROUND_Y);
      ctx.lineTo(tx + 22, GROUND_Y - 150);
      ctx.lineTo(tx + 44, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a12';
    ctx.fillRect(gateX - 8, GROUND_Y - 150, 12, 150);
    ctx.fillRect(gateX + 84, GROUND_Y - 150, 12, 150);
    ctx.fillStyle = '#a8651f';
    ctx.fillRect(gateX - 8, GROUND_Y - 150, 104, 12);
    ctx.fillRect(gateX - 8, GROUND_Y - 84, 104, 12);
    ctx.fillStyle = '#fff8ec';
    ctx.font = '700 17px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM', gateX + 44, GROUND_Y - 160);
  }

  function drawHud(state, best) {
    const metres = Math.floor(state.distance);
    // Top bar.
    ctx.fillStyle = 'rgba(43, 26, 14, 0.55)';
    rr(16, 14, 620, 56, 12);
    ctx.fill();
    text(`SCORE ${state.score}`, 34, 50, 26, PALETTE.white);
    text(`${metres} m / ${GOAL_METRES} m`, 300, 50, 22, '#ffd98a');
    // Hearts.
    for (let i = 0; i < 3; i += 1) {
      const x = 560 + i * 34;
      ctx.fillStyle = i < state.lives ? '#e74c3c' : 'rgba(255, 248, 236, 0.3)';
      ctx.beginPath();
      ctx.moveTo(x, 46);
      ctx.bezierCurveTo(x - 12, 32, x - 22, 44, x, 58);
      ctx.bezierCurveTo(x + 22, 44, x + 12, 32, x, 46);
      ctx.fill();
    }
    // Stage, dash and best on the right.
    ctx.fillStyle = 'rgba(43, 26, 14, 0.55)';
    rr(VIEW.width - 330, 14, 314, 56, 12);
    ctx.fill();
    text(STAGES[state.stageIndex].name.toUpperCase(), VIEW.width - 170, 50, 19, PALETTE.white, 'right');
    const dashReady = state.player.dashCooldown <= 0;
    ctx.fillStyle = dashReady ? '#58a447' : 'rgba(255, 248, 236, 0.45)';
    rr(VIEW.width - 150, 26, dashReady ? 118 : 118 * (1 - state.player.dashCooldown / PLAYER.dashCooldown), 12, 6);
    ctx.fill();
    text('DASH', VIEW.width - 91, 56, 13, dashReady ? '#a9df8e' : 'rgba(255, 248, 236, 0.6)', 'center');
    text(`BEST ${Math.max(best, state.score)}`, VIEW.width - 34, 92, 16, 'rgba(255, 248, 236, 0.85)', 'right');
    // Distance progress bar along the bottom.
    const progress = Math.min(1, state.distance / GOAL_METRES);
    ctx.fillStyle = 'rgba(43, 26, 14, 0.55)';
    rr(16, VIEW.height - 34, VIEW.width - 32, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#58a447';
    rr(16, VIEW.height - 34, Math.max(14, (VIEW.width - 32) * progress), 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ellipse(16 + (VIEW.width - 32) * progress, VIEW.height - 27, 9, 9);
    text('FARM', 16, VIEW.height - 44, 13, PALETTE.white);
    text('FOREST GATE', VIEW.width - 16, VIEW.height - 44, 13, PALETTE.white, 'right');
    // Farmer proximity meter on the left edge.
    const gapRatio = state.farmer.gap / 320;
    ctx.fillStyle = 'rgba(43, 26, 14, 0.55)';
    rr(16, 90, 26, 150, 10);
    ctx.fill();
    ctx.fillStyle = gapRatio > 0.5 ? '#58a447' : gapRatio > 0.25 ? '#f4d03f' : '#c0392b';
    rr(20, 90 + 142 * (1 - gapRatio), 18, 142 * gapRatio, 8);
    ctx.fill();
    text('FARMER', 52, 108, 14, PALETTE.white);
  }

  function drawStageBanner(state) {
    if (state.stageBanner <= 0) return;
    const alpha = Math.min(1, state.stageBanner);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(43, 26, 14, 0.6)';
    ctx.fillRect(0, 250, VIEW.width, 110);
    text(state.message.toUpperCase(), VIEW.width / 2, 300, 44, PALETTE.white, 'center');
    text(
      state.stageIndex === 1 ? 'The barn — mind the swinging knives!' : 'The kitchen — dodge the oven and the falling knives!',
      VIEW.width / 2,
      340,
      22,
      '#ffd98a',
      'center',
    );
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(43, 26, 14, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // The turkey, big, below the panel, with the farmer lurking behind him.
    drawTurkey(state, 300, 570, 2.0, false);
    drawFarmer({ ...state, player: { ...state.player, x: 120 }, farmer: { ...state.farmer, gap: 200 } });
    text("GOBBLE'S", VIEW.width / 2, 150, 84, PALETTE.white, 'center');
    text('GREAT ESCAPE', VIEW.width / 2, 235, 84, '#ffd98a', 'center');
    text('A turkey, a farmer, and one Thanksgiving dinner to dodge.', VIEW.width / 2, 285, 24, PALETTE.white, 'center');
    ctx.fillStyle = 'rgba(255, 248, 236, 0.92)';
    rr(VIEW.width / 2 - 330, 325, 660, 180, 16);
    ctx.fill();
    text('HOW TO PLAY', VIEW.width / 2, 358, 20, '#7a4a12', 'center');
    text('SPACE / CLICK — jump (twice for a double jump)', VIEW.width / 2, 390, 20, PALETTE.ink, 'center');
    text('↓ / hold — slide under the swinging knives', VIEW.width / 2, 420, 20, PALETTE.ink, 'center');
    text('SHIFT / X — dash (smashes hay & pumpkins)      P — pause      M — mute', VIEW.width / 2, 450, 19, PALETTE.ink, 'center');
    text('Grab corn, run 1500 m to the forest gate — don\'t get caught!', VIEW.width / 2, 480, 19, PALETTE.ink, 'center');
    // A sine blink, not a floor blink: the staged title always lands on the
    // visible half of the cycle, so the cover shot shows the prompt.
    if (Math.sin(state.time * 3) > -0.2) text('PRESS SPACE OR CLICK TO RUN', VIEW.width / 2, 545, 30, '#fff8ec', 'center');
    if (best > 0) text(`BEST SCORE ${best}`, VIEW.width / 2, 590, 20, '#ffd98a', 'center');
    text('An original game — no turkeys were harmed in the making.', VIEW.width / 2, 680, 15, 'rgba(255, 248, 236, 0.75)', 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(43, 26, 14, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text('PAUSED', VIEW.width / 2, 330, 64, PALETTE.white, 'center');
    text('Press P or click to keep running.', VIEW.width / 2, 380, 24, '#ffd98a', 'center');
  }

  function drawOver(state, best) {
    ctx.fillStyle = state.escaped ? 'rgba(46, 90, 51, 0.55)' : 'rgba(43, 26, 14, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (state.escaped) {
      drawTurkey(state, VIEW.width / 2, 370, 2.2, false);
      text('ESCAPED!', VIEW.width / 2, 180, 80, '#a9df8e', 'center');
      text('Gobble reached the forest gate — no Thanksgiving dinner today.', VIEW.width / 2, 230, 24, PALETTE.white, 'center');
    } else {
      // The farmer stands over the turkey he just caught, pitchfork in hand.
      drawFarmer({ ...state, player: { ...state.player, x: 530 }, farmer: { ...state.farmer, gap: 200 } });
      drawTurkey(state, 640, 340, 1.3, false);
      text('CAUGHT!', VIEW.width / 2, 180, 80, '#ff9d8a', 'center');
      text('The farmer got his turkey — but every great escape deserves a rematch.', VIEW.width / 2, 230, 24, PALETTE.white, 'center');
    }
    ctx.fillStyle = 'rgba(255, 248, 236, 0.92)';
    rr(VIEW.width / 2 - 260, 430, 520, 130, 16);
    ctx.fill();
    text(`SCORE  ${state.score}`, VIEW.width / 2, 472, 28, PALETTE.ink, 'center');
    text(`DISTANCE  ${Math.floor(state.distance)} m    CORN  ${state.corn}    BEST  ${Math.max(best, state.score)}`, VIEW.width / 2, 512, 20, PALETTE.ink, 'center');
    text(state.escaped ? 'The forest is safe. Run again?' : 'So close — the forest gate was waiting.', VIEW.width / 2, 542, 18, '#7a4a12', 'center');
    // The restart prompt never blinks on the end screen: the staged shot
    // must show it, whatever time the run took.
    text('PRESS R OR CLICK TO RUN AGAIN', VIEW.width / 2, 620, 28, '#fff8ec', 'center');
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 24, (Math.random() - 0.5) * state.shake * 24);
    }
    drawSky(state);
    drawHills(state);
    drawBarnBackdrop(state);
    drawGround(state);
    drawForestGate(state);
    drawLeaves(state);
    for (const pick of state.cornPicks) {
      if (pick.active) drawCorn(pick);
    }
    for (const obstacle of state.obstacles) {
      if (!obstacle.active) continue;
      if (obstacle.kind === 'fence') drawFence(obstacle);
      else if (obstacle.kind === 'hay') drawHay(obstacle);
      else if (obstacle.kind === 'puddle') drawPuddle(obstacle);
      else if (obstacle.kind === 'pumpkin') drawPumpkin(obstacle);
      else if (obstacle.kind === 'oven') drawOven(obstacle);
      else if (obstacle.kind === 'knifeFall') drawKnifeFall(obstacle);
      else if (obstacle.kind === 'swingKnife') drawSwingKnife(obstacle);
    }
    for (const projectile of state.projectiles) {
      if (projectile.active) drawRollingPin(projectile);
    }
    // Dust puffs.
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.colour;
      ellipse(particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
    // The turkey blinks while invulnerable after a hit. On the title and
    // end screens the screen functions draw their own figures instead.
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      const blinkOff = state.player.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0;
      if (!blinkOff) {
        const height = state.player.sliding ? 34 : 58;
        drawTurkey(state, state.player.x + 32, state.player.y + height, 1, screen === SCREEN_PLAY);
      }
      drawFarmer(state);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    drawStageBanner(state);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(192, 57, 43, ${state.flash * 0.9})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    ctx.restore();
  }

  return { draw };
}
