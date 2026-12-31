"use strict";
/* Aurora Hammer — match flow and input. Four ends (plus an extra end if
   tied), eight stones a side, alternating deliveries, the hammer passing
   to the team that did not score. You aim with the mouse, charge the
   weight, set the handle for curl, then sweep your stone home while
   Skip Borealis answers with simulated, skip-style shot selection. */

const canvas = document.getElementById("ice");
const ctx = canvas.getContext("2d");
document.getElementById("fallback").style.display = "none";

const params = new URLSearchParams(location.search);
const SHOT_MODE = params.get("shot");
const BOT_MODE = params.get("bot") === "1";

const G = {
  phase: "aim",            // aim | charge | slide | aiAim | endScore | matchOver
  stones: [],
  end: 1,
  hammer: 0,               // you start with last stone
  turn: 1,                 // non-hammer delivers first
  endScores: [],           // per end: [you, north]
  totals: [0, 0],
  difficulty: 1,
  aimAngle: 0,
  spin: 0.55,
  power: 0,
  displayPower: 0.4,
  displaySpin: 0.55,
  aimPath: null,
  aimRest: null,
  aimContact: false,
  nextStone: null,
  slidingStone: null,
  sweepingNow: false,
  sweepHeld: false,
  mouseDown: false,
  mouseX: SHEET.teeX,
  mouseY: SHEET.centreY,
  mouseWiggle: 0,
  brushTrail: [],
  particles: [],
  countingNow: [],
  banner: "",
  hint: "",
  overlay: null,
  aiShot: null,
  aiTimer: 0,
  settleTimer: 0,
  lastThrowTeam: -1,
  throwsThisEnd: 0,
  frozen: false            // screenshot scenes hold still
};

function freshStones() {
  const stones = [];
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < STONES_PER_END; i++) {
      stones.push(makeStone(team, SHEET.hackX, SHEET.centreY));
    }
  }
  return stones;
}

function startMatch() {
  G.end = 1;
  G.hammer = 0;
  G.endScores = [];
  G.totals = [0, 0];
  G.overlay = null;
  startEnd();
}

function startEnd() {
  G.stones = freshStones();
  G.brushTrail = [];
  G.particles = [];
  G.countingNow = [];
  G.throwsThisEnd = 0;
  G.turn = 1 - G.hammer;
  G.overlay = null;
  beginTurn();
}

function nextUndelivered(team) {
  return G.stones.find((s) => s.team === team && !s.delivered) || null;
}

function stonesLeft(team) {
  return G.stones.filter((s) => s.team === team && !s.delivered).length;
}

function beginTurn() {
  G.nextStone = nextUndelivered(G.turn);
  G.slidingStone = null;
  G.sweepingNow = false;
  G.power = 0;
  if (!G.nextStone) { finishEnd(); return; }
  G.nextStone.x = SHEET.hackX;
  G.nextStone.y = SHEET.centreY;
  G.nextStone.handleAngle = -Math.PI / 2;
  const score = countScore(G.stones.filter((s) => s.delivered));
  G.countingNow = score.counting;
  const lastStoneNote = stonesLeft(G.turn) === 1
    ? (G.hammer === G.turn ? " — the hammer stone!" : " — last stone, no hammer")
    : "";
  if (G.turn === 0 && !BOT_MODE) {
    G.phase = "aim";
    G.aimAngle = Math.atan2(SHEET.centreY - 26 - SHEET.centreY, SHEET.teeX - SHEET.hackX);
    G.banner = "Your stone" + lastStoneNote;
    G.hint = score.team === 0
      ? "You are counting " + score.points + ". Guard it, or add another."
      : score.team === 1
        ? "North counts " + score.points + ". Draw in, tap it back, or take it out."
        : "House is empty. Draw to the button and make North chase you.";
    updateAimGuide();
  } else {
    G.phase = "aiAim";
    G.aiTimer = BOT_MODE && G.turn === 0 ? 0.45 : 1.25;
    G.aiShot = chooseAiShot(G);
    G.aimAngle = G.aiShot.angle;
    G.spin = G.aiShot.spin;
    G.displaySpin = G.spin;
    G.displayPower = speedToPower(G.aiShot.speed);
    G.banner = (G.turn === 0 ? "Aurora (bot)" : "Skip Borealis") + " is reading the house" + lastStoneNote;
    G.hint = "Call: " + G.aiShot.call + "  ·  " + DIFFICULTIES[G.difficulty].label + " difficulty (keys 1–3)";
    updateAimGuide();
  }
}

function speedToPower(speed) {
  return clamp((speed - PHYSICS.minThrowSpeed) /
    (PHYSICS.maxThrowSpeed - PHYSICS.minThrowSpeed), 0, 1);
}
function powerToSpeed(power) {
  return PHYSICS.minThrowSpeed + power * (PHYSICS.maxThrowSpeed - PHYSICS.minThrowSpeed);
}

function updateAimGuide() {
  if (!G.nextStone) { G.aimPath = null; return; }
  const speed = G.phase === "charge" || G.turn === 0
    ? powerToSpeed(Math.max(G.displayPower, 0.08))
    : G.aiShot.speed;
  const idx = G.stones.indexOf(G.nextStone);
  const sim = simulateThrow(G.stones, idx,
    Math.cos(G.aimAngle) * speed, Math.sin(G.aimAngle) * speed, G.spin, false);
  G.aimPath = sim.path;
  G.aimRest = sim.rest;
  G.aimContact = !!sim.contact;
}

function deliver(angle, speed, spin) {
  const s = G.nextStone;
  s.delivered = true;
  s.active = true;
  s.moving = true;
  s.touched = false;
  s.vx = Math.cos(angle) * speed;
  s.vy = Math.sin(angle) * speed;
  s.spin = spin;
  G.slidingStone = s;
  G.lastThrowTeam = G.turn;
  G.throwsThisEnd++;
  G.phase = "slide";
  G.settleTimer = 0;
  G.banner = G.turn === 0 ? "Stone away — sweep!" : "North's stone is away…";
  G.hint = G.turn === 0
    ? "Hold Click / Space (or wiggle the mouse) to sweep: less friction, straighter line."
    : "Watch the curl. Your sweepers sit this one out.";
  Sound.ensure();
  Sound.release();
}

function finishEnd() {
  const score = countScore(G.stones);
  G.countingNow = score.counting;
  const row = [0, 0];
  if (score.team >= 0) row[score.team] = score.points;
  G.endScores[G.end - 1] = row;
  G.totals[0] += row[0];
  G.totals[1] += row[1];
  G.phase = "endScore";
  G.slidingStone = null;
  Sound.silence();
  if (score.team === 0) Sound.scoreChime(score.points);
  else if (score.team === 1) Sound.blankEnd();
  else Sound.blankEnd();

  const matchDone = G.end >= MATCH_ENDS && G.totals[0] !== G.totals[1];
  const lines = [];
  if (score.team === -1) {
    lines.push("Blank end — nobody counts.");
    lines.push("The hammer stays with " + TEAMS[G.hammer].name + ".");
  } else {
    lines.push(TEAMS[score.team].name + " scores " + score.points +
      (score.points === 1 ? " point" : " points") + " in end " + G.end + ".");
    lines.push("Shot rock sits " + Math.round(stoneDistToButton(score.counting[0])) +
      " px from the button; " + score.counting.length + " counting stone(s) ringed in gold.");
  }
  lines.push("Match score — YOU " + G.totals[0] + " : " + G.totals[1] + " NORTH");
  if (matchDone) {
    G.phase = "matchOver";
    const won = G.totals[0] > G.totals[1];
    Sound.fanfare(won);
    G.overlay = {
      title: won ? "🏆 You take the Aurora Hammer!" : "North keeps the hammer",
      lines: lines.concat(won
        ? ["Four ends, last-stone drama, and the house is yours."]
        : ["Skip Borealis read the ice a touch better. Run it back?"]),
      prompt: "Press R or click to play a new match"
    };
    G.banner = won ? "Match won " + G.totals[0] + "–" + G.totals[1] : "Match lost " + G.totals[0] + "–" + G.totals[1];
    G.hint = "Press R for a rematch. Keys 1–3 change North's difficulty.";
  } else {
    if (score.team >= 0) G.hammer = 1 - score.team;
    const extra = G.end >= MATCH_ENDS;
    G.overlay = {
      title: extra ? "Tied — extra end!" : "End " + G.end + " complete",
      lines: lines.concat(["Hammer next end: " + TEAMS[G.hammer].name +
        (G.hammer === 0 ? " (you throw last)" : " (North throws last)")]),
      prompt: "Click or press Space for " + (extra ? "the extra end" : "end " + (G.end + 1))
    };
    G.banner = G.overlay.title;
    G.hint = "Gold-ringed stones are the counters.";
  }
}

function advanceAfterEnd() {
  G.end++;
  startEnd();
}

function burst(x, y, colour, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    G.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18,
      r: 1.4 + Math.random() * 2.4, life: 0.7 + Math.random() * 0.5, colour
    });
  }
}

function updateSlide(dt) {
  const thrown = G.slidingStone;
  const playerSweeping = G.lastThrowTeam === 0 && !BOT_MODE &&
    (G.sweepHeld || G.mouseWiggle > 900);
  const aiSweeping = G.lastThrowTeam === 1 && G.aiShot && G.aiShot.sweepPlan &&
    thrown && stoneSpeed(thrown) > 120 && thrown.x > SHEET.nearHogX &&
    thrown.x < SHEET.teeX - 60;
  const botSweeping = BOT_MODE && thrown && stoneSpeed(thrown) > 150 &&
    thrown.x > SHEET.nearHogX && thrown.x < SHEET.teeX - 80 && Math.random() < 0.7;
  G.sweepingNow = !!(playerSweeping || aiSweeping || botSweeping);

  // Sub-step so fast takeouts cannot tunnel through a stone.
  const steps = 4;
  const sub = dt / steps;
  for (let k = 0; k < steps; k++) {
    for (const s of G.stones) {
      if (s.active && s.delivered && s.moving) {
        stepStone(s, sub, G.sweepingNow && s === thrown);
      }
    }
    collideStones(G.stones, (a, b, closing) => {
      if (closing > 26) {
        Sound.clack(clamp(closing / 420, 0, 1));
        burst((a.x + b.x) / 2, (a.y + b.y) / 2, "#ffffff", Math.min(16, 4 + closing / 26), 90);
      }
    });
  }

  if (thrown && G.sweepingNow && stoneSpeed(thrown) > 30 && thrown.x > SHEET.nearHogX) {
    const ang = Math.atan2(thrown.vy, thrown.vx);
    G.brushTrail.push({
      x: thrown.x + Math.cos(ang) * (STONE_R + 14),
      y: thrown.y + Math.sin(ang) * (STONE_R + 14),
      angle: ang, life: 1
    });
    if (G.brushTrail.length > 260) G.brushTrail.splice(0, G.brushTrail.length - 260);
  }

  const speed = thrown ? stoneSpeed(thrown) : 0;
  Sound.setSlide(speed, G.sweepingNow);

  const anyMoving = G.stones.some((s) => s.active && s.delivered && s.moving);
  if (!anyMoving) {
    G.settleTimer += dt;
    if (G.settleTimer > 0.55) settleStones();
  } else {
    G.settleTimer = 0;
  }
}

function settleStones() {
  Sound.silence();
  const removed = [];
  for (const s of G.stones) {
    if (!s.active || !s.delivered) continue;
    const out = stoneOutOfPlay(s);
    if (out) {
      s.active = false;
      removed.push(out);
      burst(s.x, s.y, "rgba(190,225,250,0.9)", 10, 60);
    }
  }
  if (removed.includes("hog")) {
    G.hint = "Short of the hog line — that stone comes off. More weight!";
    Sound.boards();
  } else if (removed.includes("back")) {
    G.hint = "Through the house and out the back. Less weight!";
    Sound.boards();
  } else if (removed.includes("side")) {
    G.hint = "Off the side line — stone removed.";
    Sound.boards();
  }
  G.slidingStone = null;
  G.sweepingNow = false;
  const score = countScore(G.stones.filter((s) => s.delivered));
  G.countingNow = score.counting;
  if (G.throwsThisEnd >= STONES_PER_END * 2) { finishEnd(); return; }
  G.turn = 1 - G.turn;
  beginTurn();
  if (removed.length && G.phase === "aim") {
    // Keep the removal note visible alongside the new turn banner.
    G.hint = G.hint;
  }
}

function update(dt, t) {
  // Brush marks slowly melt back into the sheet.
  for (const mark of G.brushTrail) mark.life -= dt * 0.045;
  G.brushTrail = G.brushTrail.filter((m) => m.life > 0);
  for (const p of G.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; p.life -= dt * 1.4;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  G.mouseWiggle *= Math.pow(0.02, dt);

  if (G.frozen) return;

  if (G.phase === "charge") {
    G.power = clamp(G.power + dt * 0.62, 0, 1);
    G.displayPower = G.power;
    updateAimGuide();
  } else if (G.phase === "aim") {
    G.displayPower = 0.40 + Math.sin(t * 2.2) * 0.015;
    updateAimGuide();
  } else if (G.phase === "aiAim") {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0 && G.aiShot) {
      deliver(G.aiShot.angle, G.aiShot.speed, G.aiShot.spin);
    }
  } else if (G.phase === "slide") {
    updateSlide(dt);
  }
}

/* ---------- input: mouse aim/charge/sweep, keyboard everything ---------- */

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * VIEW.w / rect.width,
    y: (evt.clientY - rect.top) * VIEW.h / rect.height
  };
}

canvas.addEventListener("mousemove", (evt) => {
  const p = canvasPos(evt);
  G.mouseWiggle += Math.hypot(p.x - G.mouseX, p.y - G.mouseY) * 6;
  G.mouseX = p.x; G.mouseY = p.y;
  if (G.phase === "aim" || G.phase === "charge") {
    const raw = Math.atan2(p.y - SHEET.centreY, Math.max(60, p.x - SHEET.hackX));
    G.aimAngle = clamp(raw, -0.17, 0.17);
  }
});

canvas.addEventListener("mousedown", (evt) => {
  Sound.ensure();
  G.mouseDown = true;
  if (G.phase === "aim" && G.turn === 0) {
    G.phase = "charge";
    G.power = 0.05;
    G.banner = "Charging… release to deliver";
  } else if (G.phase === "slide") {
    G.sweepHeld = true;
  } else if (G.phase === "endScore") {
    advanceAfterEnd();
  } else if (G.phase === "matchOver") {
    startMatch();
  }
  evt.preventDefault();
});

window.addEventListener("mouseup", () => {
  G.mouseDown = false;
  G.sweepHeld = false;
  if (G.phase === "charge") {
    deliver(G.aimAngle, powerToSpeed(Math.max(G.power, 0.06)), G.spin);
  }
});

canvas.addEventListener("wheel", (evt) => {
  if (G.phase === "aim" || G.phase === "charge") {
    G.spin = clamp(G.spin + (evt.deltaY > 0 ? -0.09 : 0.09), -1, 1);
    G.displaySpin = G.spin;
    evt.preventDefault();
  }
}, { passive: false });

const keysDown = new Set();
window.addEventListener("keydown", (evt) => {
  const key = evt.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) evt.preventDefault();
  if (keysDown.has(key)) return;
  keysDown.add(key);
  Sound.ensure();
  if (key === "m") {
    const muted = Sound.toggleMute();
    G.hint = muted ? "Sound off (M to unmute)." : "Sound on.";
  } else if (key === "r") {
    startMatch();
  } else if (key === "1" || key === "2" || key === "3") {
    G.difficulty = Number(key) - 1;
    G.hint = "North difficulty: " + DIFFICULTIES[G.difficulty].label;
  } else if (key === "q") {
    G.spin = clamp(G.spin - 0.14, -1, 1); G.displaySpin = G.spin;
  } else if (key === "e") {
    G.spin = clamp(G.spin + 0.14, -1, 1); G.displaySpin = G.spin;
  } else if (key === "arrowleft" || key === "a") {
    G.aimAngle = clamp(G.aimAngle - 0.004, -0.17, 0.17);
  } else if (key === "arrowright" || key === "d") {
    G.aimAngle = clamp(G.aimAngle + 0.004, -0.17, 0.17);
  } else if (key === " ") {
    if (G.phase === "aim" && G.turn === 0) { G.phase = "charge"; G.power = 0.05; }
    else if (G.phase === "slide") G.sweepHeld = true;
    else if (G.phase === "endScore") advanceAfterEnd();
    else if (G.phase === "matchOver") startMatch();
  }
});
window.addEventListener("keyup", (evt) => {
  const key = evt.key.toLowerCase();
  keysDown.delete(key);
  if (key === " ") {
    G.sweepHeld = false;
    if (G.phase === "charge") {
      deliver(G.aimAngle, powerToSpeed(Math.max(G.power, 0.06)), G.spin);
    }
  }
});

/* ---------- screenshot scenes: real game state, posed mid-action ----------
   ?shot=aim|slide|house|score freezes a representative moment so the
   entry screenshots are honest renders of this code. ?bot=1 self-plays. */

function placeStone(team, x, y, handleAngle) {
  const s = nextUndelivered(team);
  s.delivered = true; s.active = true; s.moving = false;
  s.x = x; s.y = y; s.handleAngle = handleAngle || -Math.PI / 2;
  G.throwsThisEnd++;
  return s;
}

function layBrushTrail(x0, y0, x1, y1, bend) {
  for (let i = 0; i <= 34; i++) {
    const t = i / 34;
    const x = lerp(x0, x1, t);
    const y = lerp(y0, y1, t) + Math.sin(t * Math.PI) * (bend || 0);
    G.brushTrail.push({ x, y, angle: Math.atan2(y1 - y0, x1 - x0), life: 0.35 + t * 0.65 });
  }
}

function setupShotScene(name) {
  G.frozen = true;
  G.endScores = [[2, 0], [0, 1]];
  G.totals = [2, 1];
  G.end = 3;
  G.hammer = 0;
  G.stones = freshStones();
  G.throwsThisEnd = 0;
  G.brushTrail = [];
  G.overlay = null;

  if (name === "aim") {
    placeStone(1, SHEET.teeX - 14, SHEET.teeY + 20, 0.7);
    placeStone(0, SHEET.teeX + 44, SHEET.teeY - 34, -2.1);
    placeStone(1, SHEET.teeX - 196, SHEET.teeY - 8, 1.9);   // centre guard
    placeStone(0, SHEET.teeX - 88, SHEET.teeY + 58, 2.8);
    G.turn = 0; G.phase = "charge";
    G.nextStone = nextUndelivered(0);
    G.nextStone.x = SHEET.hackX; G.nextStone.y = SHEET.centreY;
    G.aimAngle = 0.03; G.spin = 0.62; G.displaySpin = 0.62;
    G.power = 0.42; G.displayPower = 0.42;
    G.banner = "End 3 — your stone, hammer in hand";
    G.hint = "Charging draw weight around the guard. Release to deliver, then sweep it home.";
    updateAimGuide();
  } else if (name === "slide") {
    placeStone(0, SHEET.teeX - 30, SHEET.teeY - 26, 1.2);
    placeStone(1, SHEET.teeX + 18, SHEET.teeY + 30, -0.6);
    placeStone(1, SHEET.teeX - 178, SHEET.teeY + 44, 2.4);
    const sliding = placeStone(0, 742, SHEET.centreY - 44, 0.9);
    sliding.moving = true; sliding.vx = 252; sliding.vy = 26; sliding.spin = 0.62;
    G.turn = 0; G.phase = "slide"; G.lastThrowTeam = 0;
    G.slidingStone = sliding; G.sweepingNow = true; G.nextStone = null;
    G.displayPower = 0.44; G.displaySpin = 0.62;
    layBrushTrail(430, SHEET.centreY - 66, 776, SHEET.centreY - 40, -16);
    G.banner = "Sweep! Sweep! — holding the line";
    G.hint = "Brooms polish the ice: less friction, less curl. Hold Click/Space or wiggle to sweep.";
  } else if (name === "house") {
    // Cover scene: a crowded house, both colours counting, and one more
    // stone curling in behind its brush trail with the hammer to come.
    placeStone(0, SHEET.teeX - 10, SHEET.teeY + 8, 0.5);
    placeStone(1, SHEET.teeX + 54, SHEET.teeY - 30, -1.4);
    placeStone(0, SHEET.teeX - 40, SHEET.teeY - 32, 2.2);
    placeStone(1, SHEET.teeX + 62, SHEET.teeY + 38, 1.1);
    placeStone(0, SHEET.teeX - 96, SHEET.teeY + 52, -2.6);
    placeStone(1, SHEET.teeX - 186, SHEET.teeY - 14, 0.2);  // guard
    placeStone(1, SHEET.teeX + 8, SHEET.teeY + 78, 2.9);
    const incoming = placeStone(0, 806, SHEET.centreY - 74, 1.5);
    incoming.moving = true; incoming.vx = 214; incoming.vy = 34; incoming.spin = 0.66;
    G.turn = 0; G.phase = "slide"; G.lastThrowTeam = 0;
    G.slidingStone = incoming; G.sweepingNow = true; G.nextStone = null;
    G.displayPower = 0.42; G.displaySpin = 0.66;
    layBrushTrail(452, SHEET.centreY - 104, 842, SHEET.centreY - 68, -22);
    G.banner = "End 3 — counting two, one curling in";
    G.hint = "Red counts two with the hammer still to come. Sweepers are holding this draw on line.";
  } else if (name === "score") {
    placeStone(0, SHEET.teeX - 8, SHEET.teeY + 6, 0.4);
    placeStone(0, SHEET.teeX + 36, SHEET.teeY - 30, -1.8);
    placeStone(0, SHEET.teeX - 58, SHEET.teeY + 44, 2.5);
    placeStone(1, SHEET.teeX + 74, SHEET.teeY + 30, 1.3);
    placeStone(1, SHEET.teeX - 92, SHEET.teeY - 58, -0.9);
    placeStone(1, SHEET.teeX - 204, SHEET.teeY + 10, 0.8);
    placeStone(0, SHEET.teeX + 96, SHEET.teeY - 66, 2.0);
    placeStone(1, SHEET.teeX + 20, SHEET.teeY + 96, -2.4);
    G.end = 3; G.hammer = 1; G.turn = 0; G.phase = "endScore";
    G.nextStone = null; G.displayPower = 0; G.displaySpin = 0.4;
    const score = countScore(G.stones);
    G.countingNow = score.counting;
    G.endScores = [[2, 0], [0, 1], [3, 0]];
    G.totals = [5, 1];
    G.banner = "End 3 complete — you score 3";
    G.hint = "Gold-ringed stones count. Hammer passes to North for end 4.";
    G.overlay = {
      title: "End 3 complete",
      lines: [
        "YOU scores 3 points in end 3.",
        "Shot rock sits " + Math.round(stoneDistToButton(score.counting[0])) +
          " px from the button; 3 counting stones ringed in gold.",
        "Match score — YOU 5 : 1 NORTH",
        "Hammer next end: NORTH (North throws last)"
      ],
      prompt: "Click or press Space for end 4"
    };
  }
  const score = countScore(G.stones.filter((s) => s.delivered && s !== G.slidingStone));
  if (name !== "score") G.countingNow = score.counting;
}

/* ---------- main loop ---------- */

let lastTime = performance.now();
function frame(now) {
  const dt = clamp((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  update(dt, now / 1000);
  drawGame(ctx, G, now / 1000);
  requestAnimationFrame(frame);
}

if (SHOT_MODE) setupShotScene(SHOT_MODE);
else startMatch();
requestAnimationFrame(frame);
