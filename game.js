/**
 * myGalaxyFlipper - Complete Build with Upper Playfield Expansion
 * Features: Multi-ball, Extra Ball, Drop Targets, Shield/Ball Save, Spinner,
 * Gravity Hole, Rollover Lanes (Lane Change), Top Star Posts, Top Orbit Rail Boost,
 * 3 Warp Standup Targets, Starfield, Particles, Trails, Popups, Screen Shake,
 * Web Audio Synth, Mute Toggle & Game Over Overlay.
 */

const { Engine, World, Bodies, Body, Vector, Collision } = Matter;

// Logical table dimensions
const TABLE_WIDTH = 500;
const TABLE_HEIGHT = 820;
const LANE_WIDTH = 44; // Shooter lane width on the right
const PLAYFIELD_RIGHT = TABLE_WIDTH - LANE_WIDTH; // 456
const PLAYFIELD_CENTER = (20 + PLAYFIELD_RIGHT) / 2; // 238

// Canvas & HUD elements
const canvas = document.getElementById('pinball-canvas');
const ctx = canvas.getContext('2d');
const statusMsg = document.getElementById('status-msg');
const ballCountEl = document.getElementById('ball-count');
const scoreDisplayEl = document.getElementById('score-display');
const multDisplayEl = document.getElementById('mult-display');
const hiDisplayEl = document.getElementById('hi-display');

// Mute & Game Over overlay elements
const muteBtn = document.getElementById('mute-btn');
const gameOverOverlay = document.getElementById('gameover-overlay');
const goScoreEl = document.getElementById('go-score');
const goHiEl = document.getElementById('go-hi');
const goBadgeEl = document.getElementById('go-badge');
const restartBtn = document.getElementById('restart-btn');
const infoBtn = document.getElementById('info-btn');
const infoOverlay = document.getElementById('info-overlay');
const closeInfoBtn = document.getElementById('close-info-btn');
let isInfoOpen = false;

if (infoBtn && infoOverlay) {
  infoBtn.addEventListener('click', () => {
    isInfoOpen = true;
    leftPressed = false;
    rightPressed = false;
    plungerCharging = false;
    infoOverlay.classList.remove('hidden');
  });
}

if (closeInfoBtn && infoOverlay) {
  closeInfoBtn.addEventListener('click', () => {
    isInfoOpen = false;
    infoOverlay.classList.add('hidden');
  });
}

// Physics engine setup
const engine = Engine.create({
  gravity: { x: 0, y: 1.45 },
  positionIterations: 10,
  velocityIterations: 10
});
const world = engine.world;

// -----------------------------------------------------------------------------
// 0. WEB AUDIO API SYNTHESIZER + MUTE STATE
// -----------------------------------------------------------------------------
let audioCtx = null;
let isMuted = localStorage.getItem('myGalaxyFlipper_muted') === '1';

function updateMuteUI() {
  if (!muteBtn) return;
  muteBtn.textContent = isMuted ? 'SFX: OFF' : 'SFX: ON';
  muteBtn.classList.toggle('muted', isMuted);
}
updateMuteUI();

function ensureAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

if (muteBtn) {
  muteBtn.addEventListener('click', () => {
    ensureAudio();
    isMuted = !isMuted;
    localStorage.setItem('myGalaxyFlipper_muted', isMuted ? '1' : '0');
    updateMuteUI();
  });
}

function playSound(type) {
  if (isMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  if (type === 'flipper') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.06);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.start(now);
    osc.stop(now + 0.07);
  } else if (type === 'bumper') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.15);
    if (navigator.vibrate) navigator.vibrate(15);
  } else if (type === 'slingshot') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.start(now);
    osc.stop(now + 0.09);
    if (navigator.vibrate) navigator.vibrate(12);
  } else if (type === 'target') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(660, now + 0.05);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.15);
  } else if (type === 'spinner') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.025);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.start(now);
    osc.stop(now + 0.035);
  } else if (type === 'warp') {
    // Hyper-orbit ramp boost sound
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.22);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.26);
    if (navigator.vibrate) navigator.vibrate(20);
  } else if (type === 'hole_in') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.25);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'hole_kick') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(750, now + 0.15);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.2);
    if (navigator.vibrate) navigator.vibrate(25);
  } else if (type === 'shield') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.setValueAtTime(600, now + 0.08);
    osc.frequency.setValueAtTime(800, now + 0.16);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.32);
  } else if (type === 'multiball') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.linearRampToValueAtTime(900, now + 0.25);
    osc.frequency.linearRampToValueAtTime(400, now + 0.45);
    osc.frequency.linearRampToValueAtTime(1100, now + 0.7);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc.start(now);
    osc.stop(now + 0.76);
    if (navigator.vibrate) navigator.vibrate([40, 30, 60]);
  } else if (type === 'extraball') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523, now);
    osc.frequency.setValueAtTime(659, now + 0.1);
    osc.frequency.setValueAtTime(784, now + 0.2);
    osc.frequency.setValueAtTime(1046, now + 0.3);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.start(now);
    osc.stop(now + 0.52);
  } else if (type === 'lane') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.11);
  } else if (type === 'launch') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.25);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.start(now);
    osc.stop(now + 0.27);
  } else if (type === 'drain') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.35);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}

// -----------------------------------------------------------------------------
// VISUAL EFFECTS (STARFIELD, PARTICLES, FLOATING POPUPS, SCREEN SHAKE)
// -----------------------------------------------------------------------------
const stars = Array.from({ length: 65 }, () => ({
  x: Math.random() * PLAYFIELD_RIGHT,
  y: Math.random() * TABLE_HEIGHT,
  size: Math.random() * 1.8 + 0.5,
  speed: Math.random() * 0.4 + 0.15,
  alpha: Math.random() * 0.7 + 0.2
}));

const particles = [];
const popups = [];
let screenShake = 0;

function triggerShake(amount) {
  screenShake = Math.max(screenShake, amount);
}

function spawnSparks(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4.5 + 1.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: Math.random() * 0.04 + 0.025,
      size: Math.random() * 2.8 + 1.2,
      color
    });
  }
}

function spawnPopup(x, y, text, color = '#ffffff') {
  popups.push({ x, y, text, color, life: 1 });
}

function updateEffects() {
  screenShake = Math.max(0, screenShake - 0.6);

  const starMult = multiballActive ? 6.5 : 1;
  for (const s of stars) {
    s.y += s.speed * starMult;
    if (s.y > TABLE_HEIGHT) {
      s.y = -4;
      s.x = Math.random() * PLAYFIELD_RIGHT;
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= p.decay;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (let i = popups.length - 1; i >= 0; i--) {
    const pop = popups[i];
    pop.y -= 0.9;
    pop.life -= 0.022;
    if (pop.life <= 0) popups.splice(i, 1);
  }
}

// -----------------------------------------------------------------------------
// GAME STATE & HIGH SCORE
// -----------------------------------------------------------------------------
let leftPressed = false;
let rightPressed = false;
let plungerCharging = false;
let plungerPower = 0;

let ballNumber = 1;
let maxBalls = 3;
let score = 0;
let multiplier = 1;
const MULTIPLIERS = [1, 2, 3, 5];
let nextExtraBallScore = 10000;
let statusTimer = 0;
let multiballActive = false;
let ballSaveTimer = 0;
let isGameOver = false;

let highScore = Number(localStorage.getItem('myGalaxyFlipper_highScore') || 0);
let runStartHighScore = highScore;
if (hiDisplayEl) hiDisplayEl.textContent = `HI: ${highScore.toLocaleString()}`;

function setStatus(msg, durationFrames = 0) {
  if (statusMsg) statusMsg.textContent = msg;
  statusTimer = durationFrames;
}

function updateHud() {
  if (scoreDisplayEl) scoreDisplayEl.textContent = `SCORE: ${score.toLocaleString()}`;
  if (multDisplayEl) multDisplayEl.textContent = `${multiplier}X`;
  if (hiDisplayEl) hiDisplayEl.textContent = `HI: ${highScore.toLocaleString()}`;
  if (ballCountEl) ballCountEl.textContent = `BALL: ${ballNumber}/${maxBalls}`;
}

function addScore(basePoints, popupX = null, popupY = null, popupColor = '#ffbe0b') {
  const total = basePoints * multiplier;
  score += total;
  if (popupX !== null && popupY !== null) {
    spawnPopup(popupX, popupY, `+${total}`, popupColor);
  }
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('myGalaxyFlipper_highScore', String(highScore));
  }
  if (score >= nextExtraBallScore) {
    maxBalls++;
    nextExtraBallScore += 10000;
    playSound('extraball');
    triggerShake(6);
    setStatus('★ EXTRA BALL AWARDED! ★', 180);
    spawnPopup(PLAYFIELD_CENTER, 380, 'EXTRA BALL!', '#00ff9d');
  }
  updateHud();
}

// Flipper configuration
const FLIPPER_REST_ANGLE = 0.48;
const FLIPPER_ACTIVE_ANGLE = -0.58;
const FLIPPER_LENGTH = 76;
const FLIPPER_HEIGHT = 14;
const FLIPPER_SPEED_UP = 0.42;
const FLIPPER_SPEED_DOWN = 0.18;

const PIVOT_SPREAD = 84;
const LEFT_PIVOT = { x: PLAYFIELD_CENTER - PIVOT_SPREAD, y: 715 };
const RIGHT_PIVOT = { x: PLAYFIELD_CENTER + PIVOT_SPREAD, y: 715 };

let leftAngle = FLIPPER_REST_ANGLE;
let rightAngle = Math.PI - FLIPPER_REST_ANGLE;
let leftMovingUp = false;
let rightMovingUp = false;

const STATIC_OPTS = {
  isStatic: true,
  restitution: 0.55,
  friction: 0.01
};

// -----------------------------------------------------------------------------
// 1. BUILD TABLE GEOMETRY
// -----------------------------------------------------------------------------
const staticBodies = [];

function addWall(x, y, w, h, angle = 0) {
  const wall = Bodies.rectangle(x, y, w, h, { ...STATIC_OPTS, angle });
  staticBodies.push(wall);
  return wall;
}

addWall(TABLE_WIDTH / 2, 10, TABLE_WIDTH, 20);
addWall(10, TABLE_HEIGHT / 2, 20, TABLE_HEIGHT);
addWall(TABLE_WIDTH - 10, TABLE_HEIGHT / 2, 20, TABLE_HEIGHT);
addWall(PLAYFIELD_RIGHT, TABLE_HEIGHT - 300, 12, 600);

// Top-right curve guide
const curveSegments = 10;
const curveRadius = 110;
const curveCenterX = TABLE_WIDTH - curveRadius - 10;
const curveCenterY = curveRadius + 10;
for (let i = 0; i < curveSegments; i++) {
  const t = (i / curveSegments) * (Math.PI / 2);
  const angle = -t;
  const cx = curveCenterX + Math.cos(angle) * curveRadius;
  const cy = curveCenterY + Math.sin(angle) * curveRadius;
  addWall(cx, cy, 34, 14, angle + Math.PI / 2);
}

// Top-left corner angled wall
addWall(65, 65, 140, 16, -Math.PI / 4);

// Aligned Inlane Guides
function addAlignedGuide(pivotX, pivotY, angle, length, isLeft) {
  const dir = isLeft ? -1 : 1;
  const cx = pivotX + Math.cos(angle) * (length / 2) * dir;
  const cy = pivotY + Math.sin(angle) * (length / 2) * dir;
  addWall(
    cx - Math.cos(angle) * 4 * dir,
    cy - Math.sin(angle) * 4 * dir,
    length,
    FLIPPER_HEIGHT,
    angle
  );
}

addAlignedGuide(LEFT_PIVOT.x, LEFT_PIVOT.y, FLIPPER_REST_ANGLE, 155, true);
addAlignedGuide(RIGHT_PIVOT.x, RIGHT_PIVOT.y, -FLIPPER_REST_ANGLE, 155, false);

addWall(20, 620, 14, 120);
addWall(PLAYFIELD_RIGHT - 6, 620, 14, 120);
addWall(40, 795, 120, 16, 0.35);
addWall(416, 795, 120, 16, -0.35);

World.add(world, staticBodies);

// -----------------------------------------------------------------------------
// 2. BUMPERS, SLINGSHOTS, TARGETS, ROLLOVERS, SPINNER, GRAVITY HOLE & UPPER EXPANSION
// -----------------------------------------------------------------------------
const bumpers = [
  { x: PLAYFIELD_CENTER - 68, y: 245, r: 26, color: '#ff0055', points: 100, flash: 0, cooldown: 0 },
  { x: PLAYFIELD_CENTER + 68, y: 245, r: 26, color: '#00f0ff', points: 100, flash: 0, cooldown: 0 },
  { x: PLAYFIELD_CENTER,      y: 330, r: 30, color: '#ffbe0b', points: 150, flash: 0, cooldown: 0 }
];

bumpers.forEach((b) => {
  b.body = Bodies.circle(b.x, b.y, b.r, { isStatic: true, restitution: 1.15, friction: 0 });
  World.add(world, b.body);
});

// 2 Top Star Posts (elastic bouncing pins flanking the 3 upper rollover lanes)
const starPosts = [
  { x: PLAYFIELD_CENTER - 92, y: 95, r: 9, color: '#00f0ff', flash: 0, cooldown: 0 },
  { x: PLAYFIELD_CENTER + 92, y: 95, r: 9, color: '#00f0ff', flash: 0, cooldown: 0 }
];

starPosts.forEach((p) => {
  p.body = Bodies.circle(p.x, p.y, p.r, { isStatic: true, restitution: 1.1, friction: 0 });
  World.add(world, p.body);
});

// 3 Warp Standup Targets along the upper-left angled wall (cycle Cyan -> Yellow -> Green)
const WARP_COLORS = ['#00f0ff', '#ffbe0b', '#00ff9d'];
const warpTargets = [
  { x: 54, y: 112, r: 11, stage: 0, flash: 0, cooldown: 0 },
  { x: 78, y: 88,  r: 11, stage: 0, flash: 0, cooldown: 0 },
  { x: 102, y: 64, r: 11, stage: 0, flash: 0, cooldown: 0 }
];

warpTargets.forEach((wt) => {
  wt.body = Bodies.circle(wt.x, wt.y, wt.r, { isStatic: true, restitution: 0.95, friction: 0 });
  World.add(world, wt.body);
});

// Top Orbit Rail (Upper-Right Boost Ramp Sensor)
const orbitRail = {
  x: 378,
  y: 122,
  r: 22,
  flash: 0,
  cooldown: 0
};

const slingshots = [
  {
    name: 'left',
    verts: [{ x: 68, y: 500 }, { x: 68, y: 605 }, { x: 132, y: 635 }],
    kickDir: Vector.normalise({ x: 0.85, y: -0.55 }),
    color: '#a855f7',
    points: 50,
    flash: 0,
    cooldown: 0
  },
  {
    name: 'right',
    verts: [{ x: 408, y: 500 }, { x: 408, y: 605 }, { x: 344, y: 635 }],
    kickDir: Vector.normalise({ x: -0.85, y: -0.55 }),
    color: '#a855f7',
    points: 50,
    flash: 0,
    cooldown: 0
  }
];

slingshots.forEach((s) => {
  const cx = (s.verts[0].x + s.verts[1].x + s.verts[2].x) / 3;
  const cy = (s.verts[0].y + s.verts[1].y + s.verts[2].y) / 3;
  s.body = Bodies.fromVertices(cx, cy, [s.verts], { isStatic: true, restitution: 0.9, friction: 0.01 }, true);
  World.add(world, s.body);
});

// Left Drop Targets -> Complete all 3 to trigger MULTIBALL
const dropTargets = [
  { x: 52, y: 310, w: 12, h: 36, hit: false, cooldown: 0 },
  { x: 52, y: 358, w: 12, h: 36, hit: false, cooldown: 0 },
  { x: 52, y: 406, w: 12, h: 36, hit: false, cooldown: 0 }
];
dropTargets.forEach((t) => {
  t.body = Bodies.rectangle(t.x, t.y, t.w, t.h, { isStatic: true, restitution: 0.8 });
  World.add(world, t.body);
});

// Right Shield Targets -> Complete all 3 to activate BALL SAVE (10s)
const shieldTargets = [
  { x: PLAYFIELD_RIGHT - 32, y: 310, w: 12, h: 36, hit: false, cooldown: 0 },
  { x: PLAYFIELD_RIGHT - 32, y: 358, w: 12, h: 36, hit: false, cooldown: 0 },
  { x: PLAYFIELD_RIGHT - 32, y: 406, w: 12, h: 36, hit: false, cooldown: 0 }
];
shieldTargets.forEach((t) => {
  t.body = Bodies.rectangle(t.x, t.y, t.w, t.h, { isStatic: true, restitution: 0.8 });
  World.add(world, t.body);
});

// Top Rollover Lanes (Multiplier)
const rolloverLanes = [
  { x: PLAYFIELD_CENTER - 60, y: 95, r: 16, lit: false, cooldown: 0 },
  { x: PLAYFIELD_CENTER,      y: 95, r: 16, lit: false, cooldown: 0 },
  { x: PLAYFIELD_CENTER + 60, y: 95, r: 16, lit: false, cooldown: 0 }
];

function shiftLanes(dir) {
  if (dir === 'left') {
    const first = rolloverLanes[0].lit;
    rolloverLanes[0].lit = rolloverLanes[1].lit;
    rolloverLanes[1].lit = rolloverLanes[2].lit;
    rolloverLanes[2].lit = first;
  } else {
    const last = rolloverLanes[2].lit;
    rolloverLanes[2].lit = rolloverLanes[1].lit;
    rolloverLanes[1].lit = rolloverLanes[0].lit;
    rolloverLanes[0].lit = last;
  }
}

// High-Speed Spinner
const spinner = {
  x: 108,
  y: 175,
  w: 38,
  h: 6,
  angle: 0,
  spinVel: 0,
  tickAccum: 0,
  triggerCooldown: 0
};

// Gravity Hole (Kickout Hole)
const gravityHole = {
  x: PLAYFIELD_CENTER + 115,
  y: 455,
  r: 18,
  capturedBall: null,
  captureTimer: 0,
  cooldown: 0,
  pulse: 0
};

// -----------------------------------------------------------------------------
// 3. FLIPPERS
// -----------------------------------------------------------------------------
const leftFlipper = Bodies.rectangle(
  LEFT_PIVOT.x + FLIPPER_LENGTH / 2,
  LEFT_PIVOT.y,
  FLIPPER_LENGTH,
  FLIPPER_HEIGHT,
  { label: 'leftFlipper', isStatic: true, restitution: 0.65, friction: 0.01, chamfer: { radius: 6 } }
);

const rightFlipper = Bodies.rectangle(
  RIGHT_PIVOT.x - FLIPPER_LENGTH / 2,
  RIGHT_PIVOT.y,
  FLIPPER_LENGTH,
  FLIPPER_HEIGHT,
  { label: 'rightFlipper', isStatic: true, restitution: 0.65, friction: 0.01, chamfer: { radius: 6 } }
);

World.add(world, [leftFlipper, rightFlipper]);

function updateFlipperGeometry(body, pivot, angle) {
  const offsetX = Math.cos(angle) * (FLIPPER_LENGTH / 2);
  const offsetY = Math.sin(angle) * (FLIPPER_LENGTH / 2);
  Body.setPosition(body, { x: pivot.x + offsetX, y: pivot.y + offsetY });
  Body.setAngle(body, angle);
}

updateFlipperGeometry(leftFlipper, LEFT_PIVOT, leftAngle);
updateFlipperGeometry(rightFlipper, RIGHT_PIVOT, rightAngle);

function applyFlipperKick(ballObj, isLeft) {
  const pivot = isLeft ? LEFT_PIVOT : RIGHT_PIVOT;
  const dist = Math.hypot(ballObj.body.position.x - pivot.x, ballObj.body.position.y - pivot.y);
  const ratio = Math.min(1, Math.max(0.35, dist / FLIPPER_LENGTH));
  const kickPower = 17 + ratio * 13;

  Body.setVelocity(ballObj.body, {
    x: ballObj.body.velocity.x * 0.35 + (isLeft ? 1 : -1) * (ratio - 0.3) * 10,
    y: -kickPower
  });
}

// -----------------------------------------------------------------------------
// 4. MULTI-BALL MANAGER, PLUNGER & RESTART
// -----------------------------------------------------------------------------
const BALL_RADIUS = 11;
const BALL_SPAWN = { x: TABLE_WIDTH - 22, y: TABLE_HEIGHT - 60 };
const balls = [];

function createBall(x, y, inShooter = false, isBonus = false) {
  const body = Bodies.circle(x, y, BALL_RADIUS, {
    label: 'ball',
    restitution: 0.50,
    friction: 0.001,
    frictionAir: 0.0005,
    density: 0.012
  });
  World.add(world, body);
  const bObj = {
    body,
    inShooter,
    isBonus,
    captured: false,
    trail: [],
    leftKickCooldown: 0,
    rightKickCooldown: 0
  };
  balls.push(bObj);
  return bObj;
}

function resetPrimaryBall() {
  createBall(BALL_SPAWN.x, BALL_SPAWN.y, true, false);
  plungerPower = 0;
  multiballActive = false;
  dropTargets.forEach((t) => { t.hit = false; });
  shieldTargets.forEach((t) => { t.hit = false; });
  setStatus('HOLD SPACE / RIGHT CORNER TO LAUNCH');
  updateHud();
}

function restartGame() {
  isGameOver = false;
  if (gameOverOverlay) gameOverOverlay.classList.add('hidden');
  ballNumber = 1;
  maxBalls = 3;
  score = 0;
  multiplier = 1;
  nextExtraBallScore = 10000;
  ballSaveTimer = 0;
  runStartHighScore = highScore;
  warpTargets.forEach((wt) => { wt.stage = 0; });
  resetPrimaryBall();
}

if (restartBtn) {
  restartBtn.addEventListener('click', restartGame);
}

function launchShooterBalls() {
  if (plungerPower < 0.05) return;
  let launchedAny = false;
  for (const b of balls) {
    if (b.inShooter) {
      const forceY = -(19 + plungerPower * 16);
      Body.setVelocity(b.body, { x: -0.5, y: forceY });
      b.inShooter = false;
      launchedAny = true;
    }
  }
  if (launchedAny) {
    plungerPower = 0;
    setStatus('IN PLAY');
    playSound('launch');
  }
}

function triggerMultiball() {
  if (multiballActive) return;
  multiballActive = true;
  playSound('multiball');
  triggerShake(8);
  setStatus('⚡ HYPER MULTIBALL! ⚡', 220);
  addScore(1000, PLAYFIELD_CENTER, 350, '#ff007f');
  spawnSparks(PLAYFIELD_CENTER, 180, '#ff007f', 28);

  const b1 = createBall(PLAYFIELD_CENTER - 40, 175, false, true);
  Body.setVelocity(b1.body, { x: -5, y: -2 });
  const b2 = createBall(PLAYFIELD_CENTER + 40, 175, false, true);
  Body.setVelocity(b2.body, { x: 5, y: -2 });
}

function triggerBallSaveShield() {
  ballSaveTimer = 600; // 10 seconds at 60fps
  playSound('shield');
  triggerShake(4);
  setStatus('🛡 SHIELD ACTIVE: BALL SAVE 10S!', 160);
  addScore(500, PLAYFIELD_RIGHT - 55, 350, '#00ff9d');
  spawnSparks(PLAYFIELD_RIGHT - 32, 358, '#00ff9d', 20);
}

resetPrimaryBall();

// -----------------------------------------------------------------------------
// 5. INPUT HANDLING (KEYBOARD & MOBILE TOUCH + LANE CHANGE)
// -----------------------------------------------------------------------------
function hasBallInShooter() {
  return balls.some((b) => b.inShooter);
}

window.addEventListener('keydown', (e) => {
  if (isGameOver) return;
  ensureAudio();
  if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && !leftPressed) {
    leftPressed = true;
    shiftLanes('left');
    playSound('flipper');
  }
  if ((e.code === 'ArrowRight' || e.code === 'KeyD') && !rightPressed) {
    rightPressed = true;
    shiftLanes('right');
    playSound('flipper');
  }
  if (e.code === 'Space' || e.code === 'ArrowDown') {
    e.preventDefault();
    plungerCharging = true;
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') leftPressed = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') rightPressed = false;
  if (e.code === 'Space' || e.code === 'ArrowDown') {
    plungerCharging = false;
    launchShooterBalls();
  }
});

const touchLeft = document.getElementById('touch-left');
const touchRight = document.getElementById('touch-right');
const touchPlunger = document.getElementById('touch-plunger');

touchLeft.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (isGameOver) return;
  ensureAudio();
  if (!leftPressed) { shiftLanes('left'); playSound('flipper'); }
  leftPressed = true;
});
touchLeft.addEventListener('pointerup', () => { leftPressed = false; });
touchLeft.addEventListener('pointercancel', () => { leftPressed = false; });
touchLeft.addEventListener('pointerleave', () => { leftPressed = false; });

touchRight.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (isGameOver) return;
  ensureAudio();
  if (!rightPressed) { shiftLanes('right'); playSound('flipper'); }
  rightPressed = true;
});
touchRight.addEventListener('pointerup', () => { rightPressed = false; });
touchRight.addEventListener('pointercancel', () => { rightPressed = false; });
touchRight.addEventListener('pointerleave', () => { rightPressed = false; });

touchPlunger.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (isGameOver) return;
  ensureAudio();
  if (hasBallInShooter()) {
    plungerCharging = true;
  } else {
    if (!rightPressed) { shiftLanes('right'); playSound('flipper'); }
    rightPressed = true;
  }
});
touchPlunger.addEventListener('pointerup', () => {
  if (plungerCharging) { plungerCharging = false; launchShooterBalls(); }
  rightPressed = false;
});
touchPlunger.addEventListener('pointercancel', () => {
  plungerCharging = false;
  rightPressed = false;
});

// -----------------------------------------------------------------------------
// 6. MAIN LOOP (PHYSICS SUB-STEPPING + RENDERING)
// -----------------------------------------------------------------------------
const FIXED_DELTA = 1000 / 60;
const SUB_STEPS = 4;
const MAX_SPEED = 29;

function updatePhysics() {
  if (isGameOver || isInfoOpen) return;

  if (statusTimer > 0) {
    statusTimer--;
    if (statusTimer === 0 && !hasBallInShooter()) {
      statusMsg.textContent = multiballActive ? 'MULTIBALL IN PLAY' : 'IN PLAY';
    }
  }

  if (ballSaveTimer > 0) ballSaveTimer--;

  if (plungerCharging && hasBallInShooter()) {
    plungerPower = Math.min(1, plungerPower + 0.025);
  }

  // Spinner rotation & tick scoring
  if (spinner.triggerCooldown > 0) spinner.triggerCooldown--;
  if (spinner.spinVel > 0.05) {
    spinner.angle += spinner.spinVel;
    spinner.tickAccum += spinner.spinVel;
    spinner.spinVel *= 0.965;
    if (spinner.tickAccum >= Math.PI) {
      spinner.tickAccum -= Math.PI;
      addScore(25, spinner.x, spinner.y - 16, '#00f0ff');
      playSound('spinner');
    }
  }

  // Gravity Hole capture & kickout timer
  gravityHole.pulse += 0.08;
  if (gravityHole.cooldown > 0) gravityHole.cooldown--;
  if (gravityHole.capturedBall) {
    const bBody = gravityHole.capturedBall.body;
    Body.setPosition(bBody, { x: gravityHole.x, y: gravityHole.y });
    Body.setVelocity(bBody, { x: 0, y: 0 });
    gravityHole.captureTimer--;
    if (gravityHole.captureTimer <= 0) {
      const released = gravityHole.capturedBall;
      released.captured = false;
      gravityHole.capturedBall = null;
      gravityHole.cooldown = 75;
      Body.setVelocity(released.body, { x: -12 + Math.random() * 4, y: -17 });
      playSound('hole_kick');
      triggerShake(5);
      spawnSparks(gravityHole.x, gravityHole.y, '#c084fc', 22);
      addScore(750, gravityHole.x, gravityHole.y - 24, '#c084fc');
    }
  }

  for (let i = 0; i < SUB_STEPS; i++) {
    const prevLeft = leftAngle;
    const targetLeft = leftPressed ? FLIPPER_ACTIVE_ANGLE : FLIPPER_REST_ANGLE;
    const speedLeft = (leftPressed ? FLIPPER_SPEED_UP : FLIPPER_SPEED_DOWN) / SUB_STEPS;
    if (leftAngle < targetLeft) leftAngle = Math.min(targetLeft, leftAngle + speedLeft);
    else if (leftAngle > targetLeft) leftAngle = Math.max(targetLeft, leftAngle - speedLeft);
    leftMovingUp = leftAngle < prevLeft;
    updateFlipperGeometry(leftFlipper, LEFT_PIVOT, leftAngle);

    const prevRight = rightAngle;
    const targetRight = rightPressed ? Math.PI - FLIPPER_ACTIVE_ANGLE : Math.PI - FLIPPER_REST_ANGLE;
    const speedRight = (rightPressed ? FLIPPER_SPEED_UP : FLIPPER_SPEED_DOWN) / SUB_STEPS;
    if (rightAngle < targetRight) rightAngle = Math.min(targetRight, rightAngle + speedRight);
    else if (rightAngle > targetRight) rightAngle = Math.max(targetRight, rightAngle - speedRight);
    rightMovingUp = rightAngle > prevRight;
    updateFlipperGeometry(rightFlipper, RIGHT_PIVOT, rightAngle);

    Engine.update(engine, FIXED_DELTA / SUB_STEPS);

    bumpers.forEach((b) => { if (b.cooldown > 0) b.cooldown--; });
    starPosts.forEach((p) => { if (p.cooldown > 0) p.cooldown--; });
    warpTargets.forEach((wt) => { if (wt.cooldown > 0) wt.cooldown--; });
    if (orbitRail.cooldown > 0) orbitRail.cooldown--;
    slingshots.forEach((s) => { if (s.cooldown > 0) s.cooldown--; });
    dropTargets.forEach((t) => { if (t.cooldown > 0) t.cooldown--; });
    shieldTargets.forEach((t) => { if (t.cooldown > 0) t.cooldown--; });
    rolloverLanes.forEach((l) => { if (l.cooldown > 0) l.cooldown--; });

    for (const ballObj of balls) {
      if (ballObj.captured) continue;
      const bBody = ballObj.body;
      if (ballObj.leftKickCooldown > 0) ballObj.leftKickCooldown--;
      if (ballObj.rightKickCooldown > 0) ballObj.rightKickCooldown--;

      // Flipper kicks
      if (leftMovingUp && ballObj.leftKickCooldown === 0 && Collision.collides(bBody, leftFlipper)) {
        applyFlipperKick(ballObj, true);
        ballObj.leftKickCooldown = 12;
        spawnSparks(bBody.position.x, bBody.position.y, '#00f0ff', 6);
      }
      if (rightMovingUp && ballObj.rightKickCooldown === 0 && Collision.collides(bBody, rightFlipper)) {
        applyFlipperKick(ballObj, false);
        ballObj.rightKickCooldown = 12;
        spawnSparks(bBody.position.x, bBody.position.y, '#00f0ff', 6);
      }

      // Pop Bumpers
      for (const b of bumpers) {
        if (b.cooldown === 0 && Collision.collides(bBody, b.body)) {
          const dir = Vector.normalise({ x: bBody.position.x - b.x, y: bBody.position.y - b.y });
          Body.setVelocity(bBody, { x: dir.x * 16, y: dir.y * 16 });
          b.flash = 1;
          b.cooldown = 12;
          triggerShake(3.2);
          spawnSparks(bBody.position.x, bBody.position.y, b.color, 14);
          addScore(b.points, b.x, b.y - b.r, b.color);
          playSound('bumper');
        }
      }

      // Top Star Posts (elastic pins next to rollover lanes)
      for (const p of starPosts) {
        if (p.cooldown === 0 && Collision.collides(bBody, p.body)) {
          const dir = Vector.normalise({ x: bBody.position.x - p.x, y: bBody.position.y - p.y });
          Body.setVelocity(bBody, { x: dir.x * 11, y: dir.y * 11 });
          p.flash = 1;
          p.cooldown = 14;
          spawnSparks(bBody.position.x, bBody.position.y, p.color, 8);
          addScore(50, p.x, p.y - 12, p.color);
          playSound('lane');
        }
      }

      // 3 Warp Standup Targets (upper-left angled bank)
      for (const wt of warpTargets) {
        if (wt.cooldown === 0 && Collision.collides(bBody, wt.body)) {
          wt.stage = (wt.stage + 1) % 3;
          wt.flash = 1;
          wt.cooldown = 20;
          const col = WARP_COLORS[wt.stage];
          spawnSparks(wt.x, wt.y, col, 12);
          addScore(200, wt.x + 18, wt.y + 8, col);
          playSound('target');
          if (warpTargets.every((t) => t.stage === 2)) {
            addScore(1500, PLAYFIELD_CENTER, 150, '#00ff9d');
            setStatus('★ WARP BONUS +1500! ★', 140);
            triggerShake(4.5);
            spawnSparks(80, 88, '#00ff9d', 24);
            setTimeout(() => { warpTargets.forEach((t) => { t.stage = 0; }); }, 1500);
          }
        }
      }

      // Top Orbit Rail (Upper-Right Boost Ramp)
      if (!ballObj.inShooter && orbitRail.cooldown === 0) {
        const dist = Math.hypot(bBody.position.x - orbitRail.x, bBody.position.y - orbitRail.y);
        if (dist < orbitRail.r + BALL_RADIUS) {
          orbitRail.cooldown = 70;
          orbitRail.flash = 1;
          Body.setVelocity(bBody, { x: -13, y: -12 });
          spawnSparks(orbitRail.x, orbitRail.y, '#00f0ff', 18);
          addScore(500, orbitRail.x - 10, orbitRail.y - 18, '#00f0ff');
          setStatus('ORBIT BOOST +500!', 100);
          playSound('warp');
        }
      }

      // Slingshots
      for (const s of slingshots) {
        if (s.cooldown === 0 && Collision.collides(bBody, s.body)) {
          Body.setVelocity(bBody, { x: s.kickDir.x * 15, y: s.kickDir.y * 15 });
          s.flash = 1;
          s.cooldown = 16;
          triggerShake(2.2);
          spawnSparks(bBody.position.x, bBody.position.y, s.color, 10);
          addScore(s.points, bBody.position.x, bBody.position.y - 12, s.color);
          playSound('slingshot');
        }
      }

      // Left Drop Targets (Multiball)
      for (const t of dropTargets) {
        if (!t.hit && t.cooldown === 0 && Collision.collides(bBody, t.body)) {
          t.hit = true;
          t.cooldown = 20;
          triggerShake(4);
          spawnSparks(t.x + 8, t.y, '#ffbe0b', 16);
          addScore(300, t.x + 28, t.y, '#ffbe0b');
          playSound('target');
          if (dropTargets.every((dt) => dt.hit)) {
            triggerMultiball();
            setTimeout(() => { dropTargets.forEach((dt) => { dt.hit = false; }); }, 4000);
          }
        }
      }

      // Right Shield Targets (Ball Save)
      for (const t of shieldTargets) {
        if (!t.hit && t.cooldown === 0 && Collision.collides(bBody, t.body)) {
          t.hit = true;
          t.cooldown = 20;
          triggerShake(4);
          spawnSparks(t.x - 8, t.y, '#00ff9d', 16);
          addScore(300, t.x - 28, t.y, '#00ff9d');
          playSound('target');
          if (shieldTargets.every((st) => st.hit)) {
            triggerBallSaveShield();
            setTimeout(() => { shieldTargets.forEach((st) => { st.hit = false; }); }, 4000);
          }
        }
      }

      // Spinner
      if (spinner.triggerCooldown === 0) {
        const dx = Math.abs(bBody.position.x - spinner.x);
        const dy = Math.abs(bBody.position.y - spinner.y);
        if (dx < spinner.w / 2 + 8 && dy < 12) {
          const speed = Vector.magnitude(bBody.velocity);
          spinner.spinVel = Math.min(1.6, 0.45 + speed * 0.08);
          spinner.triggerCooldown = 22;
          spawnSparks(spinner.x, spinner.y, '#00f0ff', 8);
        }
      }

      // Gravity Hole
      if (!gravityHole.capturedBall && gravityHole.cooldown === 0) {
        const dist = Math.hypot(bBody.position.x - gravityHole.x, bBody.position.y - gravityHole.y);
        if (dist < gravityHole.r - 2) {
          gravityHole.capturedBall = ballObj;
          gravityHole.captureTimer = 55;
          ballObj.captured = true;
          Body.setVelocity(bBody, { x: 0, y: 0 });
          playSound('hole_in');
          setStatus('GRAVITY HOLE LOCK!', 60);
        }
      }

      // Rollover Lanes
      for (const lane of rolloverLanes) {
        const dist = Math.hypot(bBody.position.x - lane.x, bBody.position.y - lane.y);
        if (dist < lane.r + BALL_RADIUS && lane.cooldown === 0) {
          lane.cooldown = 40;
          lane.lit = true;
          spawnSparks(lane.x, lane.y, '#00ff9d', 8);
          addScore(200, lane.x, lane.y - 16, '#00ff9d');
          playSound('lane');
          if (rolloverLanes.every((l) => l.lit)) {
            rolloverLanes.forEach((l) => { l.lit = false; });
            const nextIdx = Math.min(MULTIPLIERS.length - 1, MULTIPLIERS.indexOf(multiplier) + 1);
            if (MULTIPLIERS[nextIdx] > multiplier) {
              multiplier = MULTIPLIERS[nextIdx];
              setStatus(`MULTIPLIER ${multiplier}X!`, 140);
            } else {
              addScore(1500, PLAYFIELD_CENTER, 120, '#00ff9d');
              setStatus('MAX MULT BONUS +1500!', 140);
            }
            updateHud();
          }
        }
      }

      const speed = Vector.magnitude(bBody.velocity);
      if (speed > MAX_SPEED) {
        Body.setVelocity(bBody, Vector.mult(Vector.normalise(bBody.velocity), MAX_SPEED));
      }
    }
  }

  for (const bObj of balls) {
    bObj.trail.push({ x: bObj.body.position.x, y: bObj.body.position.y });
    if (bObj.trail.length > 10) bObj.trail.shift();
  }

  bumpers.forEach((b) => { b.flash = Math.max(0, b.flash - 0.08); });
  starPosts.forEach((p) => { p.flash = Math.max(0, p.flash - 0.08); });
  warpTargets.forEach((wt) => { wt.flash = Math.max(0, wt.flash - 0.08); });
  orbitRail.flash = Math.max(0, orbitRail.flash - 0.05);
  slingshots.forEach((s) => { s.flash = Math.max(0, s.flash - 0.08); });
  updateEffects();

  // Check drained balls (with Ball Save protection)
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (b.inShooter && b.body.position.x < PLAYFIELD_RIGHT - 15) {
      b.inShooter = false;
      if (statusTimer === 0) setStatus('IN PLAY');
    }
    if (b.body.position.y > TABLE_HEIGHT + 25) {
      if (ballSaveTimer > 0 && !b.isBonus) {
        Body.setPosition(b.body, { x: PLAYFIELD_CENTER, y: 170 });
        Body.setVelocity(b.body, { x: (Math.random() - 0.5) * 6, y: -6 });
        b.trail = [];
        ballSaveTimer = 0;
        playSound('shield');
        spawnSparks(PLAYFIELD_CENTER, 760, '#00ff9d', 24);
        setStatus('🛡 BALL SAVED! 🛡', 140);
      } else {
        World.remove(world, b.body);
        balls.splice(i, 1);
        playSound('drain');
      }
    }
  }

  if (balls.length === 0) {
    multiballActive = false;
    if (ballNumber < maxBalls) {
      ballNumber++;
      multiplier = 1;
      resetPrimaryBall();
    } else {
      isGameOver = true;
      if (goScoreEl) goScoreEl.textContent = score.toLocaleString();
      if (goHiEl) goHiEl.textContent = highScore.toLocaleString();
      if (goBadgeEl) goBadgeEl.classList.toggle('hidden', score <= runStartHighScore || score === 0);
      if (gameOverOverlay) gameOverOverlay.classList.remove('hidden');
      setStatus('GAME OVER');
    }
  } else if (balls.length === 1 && multiballActive) {
    multiballActive = false;
  }
}

function drawPolygon(body, fillStyle, strokeStyle) {
  ctx.beginPath();
  const verts = body.vertices;
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < verts.length; i++) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function render() {
  ctx.save();

  if (screenShake > 0) {
    const sx = (Math.random() - 0.5) * screenShake * 2;
    const sy = (Math.random() - 0.5) * screenShake * 2;
    ctx.translate(sx, sy);
  }

  ctx.fillStyle = multiballActive ? '#12081f' : '#050814';
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // Starfield
  for (const s of stars) {
    ctx.fillStyle = multiballActive
      ? `rgba(255, 100, 200, ${s.alpha})`
      : `rgba(180, 235, 255, ${s.alpha})`;
    if (multiballActive) {
      ctx.fillRect(s.x, s.y, s.size * 0.8, s.size * 7);
    } else {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sci-fi grid
  ctx.strokeStyle = multiballActive ? 'rgba(255, 0, 128, 0.08)' : 'rgba(0, 240, 255, 0.04)';
  ctx.lineWidth = 1;
  for (let x = 0; x < PLAYFIELD_RIGHT; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, TABLE_HEIGHT); ctx.stroke();
  }
  for (let y = 0; y < TABLE_HEIGHT; y += 30) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PLAYFIELD_RIGHT, y); ctx.stroke();
  }

  // Top Orbit Rail (Upper-Right Boost Sensor)
  ctx.save();
  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 6 + orbitRail.flash * 22;
  ctx.beginPath();
  ctx.arc(orbitRail.x, orbitRail.y, orbitRail.r, 0, Math.PI * 2);
  ctx.fillStyle = orbitRail.flash > 0.2 ? 'rgba(0, 240, 255, 0.45)' : 'rgba(0, 240, 255, 0.08)';
  ctx.fill();
  ctx.strokeStyle = orbitRail.flash > 0.2 ? '#ffffff' : '#00f0ff';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'bold 7px Courier New';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00f0ff';
  ctx.fillText('ORBIT', orbitRail.x, orbitRail.y + 3);
  ctx.restore();

  // Top Rollover Lanes
  for (const lane of rolloverLanes) {
    ctx.save();
    if (lane.lit) {
      ctx.shadowColor = '#00ff9d';
      ctx.shadowBlur = 15;
    }
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = lane.lit ? '#00ff9d' : 'rgba(0, 255, 157, 0.12)';
    ctx.fill();
    ctx.strokeStyle = '#00ff9d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Top Star Posts
  for (const p of starPosts) {
    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 6 + p.flash * 16;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + p.flash * 2, 0, Math.PI * 2);
    ctx.fillStyle = p.flash > 0.2 ? '#ffffff' : '#0b132b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = p.color;
    ctx.stroke();
    ctx.restore();
  }

  // 3 Warp Standup Targets (upper-left angled bank)
  for (const wt of warpTargets) {
    const col = WARP_COLORS[wt.stage];
    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = 8 + wt.flash * 18;
    ctx.beginPath();
    ctx.arc(wt.x, wt.y, wt.r + wt.flash * 2, 0, Math.PI * 2);
    ctx.fillStyle = wt.flash > 0.2 ? '#ffffff' : col;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  }

  // Center table labels
  ctx.fillStyle = multiballActive ? '#ff007f' : 'rgba(0, 240, 255, 0.28)';
  ctx.font = 'bold 14px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText(multiballActive ? 'MULTIBALL!' : `${multiplier}X SCORE`, PLAYFIELD_CENTER, 470);
  ctx.fillStyle = 'rgba(255, 190, 11, 0.42)';
  ctx.font = '9px Courier New';
  ctx.fillText('L-TARGETS: MULTIBALL  |  R-TARGETS: SHIELD', PLAYFIELD_CENTER, 488);

  // Gravity Hole
  ctx.save();
  const pulseSize = Math.sin(gravityHole.pulse) * 3;
  ctx.shadowColor = '#c084fc';
  ctx.shadowBlur = gravityHole.capturedBall ? 25 : 12;
  ctx.beginPath();
  ctx.arc(gravityHole.x, gravityHole.y, gravityHole.r + pulseSize * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = gravityHole.capturedBall ? '#581c87' : '#090314';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = gravityHole.capturedBall ? '#ffffff' : '#c084fc';
  ctx.stroke();
  ctx.font = 'bold 8px Courier New';
  ctx.fillStyle = '#c084fc';
  ctx.fillText('HOLE', gravityHole.x, gravityHole.y + 3);
  ctx.restore();

  // Spinner
  ctx.save();
  ctx.translate(spinner.x, spinner.y);
  const scaleY = Math.cos(spinner.angle);
  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-spinner.w / 2 - 4, 0);
  ctx.lineTo(spinner.w / 2 + 4, 0);
  ctx.stroke();
  ctx.fillStyle = spinner.spinVel > 0.2 ? '#ffffff' : '#00f0ff';
  ctx.fillRect(-spinner.w / 2, -Math.max(2, Math.abs(scaleY) * 10), spinner.w, Math.max(4, Math.abs(scaleY) * 20));
  ctx.restore();

  // Ball Save (Shield) light between flippers
  if (ballSaveTimer > 0) {
    const blink = Math.floor(ballSaveTimer / 8) % 2 === 0 || ballSaveTimer > 180;
    if (blink) {
      ctx.save();
      ctx.shadowColor = '#00ff9d';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(PLAYFIELD_CENTER, 765, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#00ff9d';
      ctx.fill();
      ctx.fillStyle = '#050814';
      ctx.font = 'bold 7px Courier New';
      ctx.fillText('SAVE', PLAYFIELD_CENTER, 767);
      ctx.restore();
    }
  }

  // Shooter lane
  ctx.fillStyle = 'rgba(255, 190, 11, 0.05)';
  ctx.fillRect(PLAYFIELD_RIGHT + 6, 220, LANE_WIDTH - 16, TABLE_HEIGHT - 220);

  // Plunger
  const springHeight = 20 + (1 - plungerPower) * 45;
  ctx.fillStyle = plungerCharging ? '#ff0055' : '#ffbe0b';
  ctx.fillRect(TABLE_WIDTH - 34, TABLE_HEIGHT - springHeight, 24, springHeight);

  // Walls
  for (const wall of staticBodies) drawPolygon(wall, '#13223b', '#00f0ff');

  // Left Drop Targets
  for (const t of dropTargets) {
    ctx.save();
    if (!t.hit) { ctx.shadowColor = '#ffbe0b'; ctx.shadowBlur = 12; }
    drawPolygon(t.body, t.hit ? 'rgba(255, 190, 11, 0.15)' : '#ffbe0b', t.hit ? '#554400' : '#ffffff');
    ctx.restore();
  }

  // Right Shield Targets
  for (const t of shieldTargets) {
    ctx.save();
    if (!t.hit) { ctx.shadowColor = '#00ff9d'; ctx.shadowBlur = 12; }
    drawPolygon(t.body, t.hit ? 'rgba(0, 255, 157, 0.15)' : '#00ff9d', t.hit ? '#00442a' : '#ffffff');
    ctx.restore();
  }

  // Slingshots
  for (const s of slingshots) {
    ctx.save();
    if (s.flash > 0) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 18 * s.flash; }
    drawPolygon(s.body, s.flash > 0.2 ? '#ffffff' : '#1b1035', s.color);
    ctx.restore();
  }

  // Pop Bumpers
  for (const b of bumpers) {
    ctx.save();
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 10 + b.flash * 24;
    const radius = b.r + b.flash * 4;
    ctx.beginPath();
    ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = b.flash > 0.3 ? '#ffffff' : '#0b132b';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = b.color;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(b.x, b.y, radius * 0.55, 0, Math.PI * 2);
    ctx.strokeStyle = b.flash > 0.2 ? b.color : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Flippers
  ctx.save();
  ctx.shadowColor = '#00f0ff';
  ctx.shadowBlur = 8;
  drawPolygon(leftFlipper, '#00f0ff', '#ffffff');
  drawPolygon(rightFlipper, '#00f0ff', '#ffffff');
  ctx.restore();
  [LEFT_PIVOT, RIGHT_PIVOT].forEach((p) => {
    ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#050811'; ctx.fill();
  });

  // Ball Trails & Active Balls
  for (const bObj of balls) {
    for (let i = 0; i < bObj.trail.length; i++) {
      const pt = bObj.trail[i];
      const alpha = (i + 1) / bObj.trail.length;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, BALL_RADIUS * alpha * 0.78, 0, Math.PI * 2);
      ctx.fillStyle = bObj.isBonus
        ? `rgba(255, 0, 127, ${alpha * 0.28})`
        : `rgba(0, 240, 255, ${alpha * 0.25})`;
      ctx.fill();
    }

    const bx = bObj.body.position.x;
    const by = bObj.body.position.y;
    const grad = ctx.createRadialGradient(bx - 3, by - 3, 2, bx, by, BALL_RADIUS);
    if (bObj.isBonus) {
      grad.addColorStop(0, '#fff5cc');
      grad.addColorStop(0.5, '#ffbe0b');
      grad.addColorStop(1, '#ff0055');
    } else {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#a8e6ff');
      grad.addColorStop(1, '#2a4a7f');
    }
    ctx.beginPath();
    ctx.arc(bx, by, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = bObj.isBonus ? '#ffbe0b' : '#00f0ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Spark Particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating Score Popups
  ctx.font = 'bold 13px Courier New';
  ctx.textAlign = 'center';
  for (const pop of popups) {
    ctx.globalAlpha = Math.max(0, pop.life);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

function gameLoop() {
  updatePhysics();
  render();
  requestAnimationFrame(gameLoop);
}

gameLoop();