// Gobble's Great Escape — tuning, stages and the autumn palette.
// One job: every number and colour the rest of the game shares lives here.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-great-escape-best';

// The run is 1500 metres long: farmyard, barn, then the kitchen, then the
// forest gate and freedom. One metre is 25 scrolled pixels.
export const GOAL_METRES = 1500;
export const PX_PER_METRE = 25;
export const TURKEY_X = 230;

export const PLAYER = {
  width: 64,
  height: 58,
  slideHeight: 34,
  jumpVelocity: -1150,
  // The second jump is deliberately weaker: a full-strength double jump at
  // the first jump's apex would carry the turkey clean off the top of the
  // screen, while this one still clears every hazard from the ground.
  doubleJumpVelocity: -700,
  gravity: 2000,
  dashTime: 0.35,
  dashSpeed: 950,
  dashCooldown: 2.2,
  invulnerableTime: 1.2,
};

export const RUN = {
  baseSpeed: 400,
  speedPerStage: 55,
  maxSpeed: 640,
};

export const FARMER = {
  startGap: 300,
  maxGap: 320,
  stumbleGain: 95,
  puddleGain: 55,
  recoverPerSecond: 11,
  cornPushback: 9,
  throwEveryMin: 6,
  throwEveryMax: 9,
};

export const LIVES = 3;
export const CORN_SCORE = 25;
export const STAGE_BONUS = 250;

// Stages in run order. Each stage brings its own backdrop, hazards and pace.
export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    to: 500,
    skyTop: '#f7b733',
    skyBottom: '#f97b2d',
    sun: '#fff3c4',
    hill: '#b4762a',
    hillFar: '#d99a3d',
    ground: '#a8651f',
    groundTop: '#c98a3a',
    accent: '#7a4a12',
    hazards: ['fence', 'hay', 'puddle', 'pumpkin'],
  },
  {
    name: 'The Barn',
    from: 500,
    to: 1000,
    skyTop: '#8a4b2d',
    skyBottom: '#c97b3d',
    sun: '#ffe9b0',
    hill: '#5e3018',
    hillFar: '#7d4522',
    ground: '#6e4420',
    groundTop: '#8a5a2b',
    accent: '#3f2410',
    hazards: ['fence', 'hay', 'puddle', 'pumpkin', 'swingKnife'],
  },
  {
    name: 'The Kitchen',
    from: 1000,
    to: 1500,
    skyTop: '#5d3a4e',
    skyBottom: '#b0623f',
    sun: '#ffd98a',
    hill: '#4a2a3a',
    hillFar: '#6b3d4b',
    ground: '#7a4a30',
    groundTop: '#96603c',
    accent: '#33201f',
    hazards: ['fence', 'hay', 'oven', 'knifeFall', 'swingKnife'],
  },
];

// Warm autumn farm palette shared by the turkey, the farmer and the props.
export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyBelly: '#c98a3a',
  turkeyHead: '#d9a05b',
  turkeyWattle: '#c0392b',
  turkeyBeak: '#e67e22',
  turkeyFeather: '#6e4420',
  turkeyFeatherTip: '#e67e22',
  farmerHat: '#5d4037',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#2e5a88',
  farmerSkin: '#e8b88a',
  corn: '#f4d03f',
  cornHusk: '#58a447',
  knifeBlade: '#d5d8dc',
  knifeHandle: '#4a2c1a',
  ovenBody: '#3b3b3b',
  ovenGlow: '#ff7b24',
  pumpkin: '#e67e22',
  pumpkinStem: '#4e7a3a',
  leafA: '#e67e22',
  leafB: '#f4d03f',
  leafC: '#b03a2e',
  white: '#fff8ec',
  ink: '#2b1a0e',
};
