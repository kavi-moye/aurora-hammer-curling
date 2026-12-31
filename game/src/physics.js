"use strict";
/* Aurora Hammer — stone physics: ice friction, the curl that bends a
   rotating stone sideways (more as it slows), sweeping that polishes the
   ice ahead of it, and granite-on-granite collisions. Pure functions of
   stone state, so the aim guide and the AI can simulate with the exact
   same rules the real throw obeys. */

function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0,
    spin: 0,                 // -1 (counter-clockwise handle) .. +1 (clockwise)
    handleAngle: -Math.PI / 2,
    active: false,           // in play once delivered (waiting stones sit off-sheet)
    moving: false,
    touched: false,          // has made contact (hog-line rule exemption)
    delivered: false,        // has crossed / been released this end
    resting: false
  };
}

function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }

/* One integration step for a single stone. `sweeping` only helps the
   stone the sweepers are working on, and only while it still slides. */
function stepStone(s, dt, sweeping) {
  const speed = stoneSpeed(s);
  if (speed <= 0) { s.moving = false; return; }
  const ux = s.vx / speed, uy = s.vy / speed;

  // Curl: lateral acceleration perpendicular to travel. A clockwise
  // handle (spin > 0) bends the stone to its right; the bend grows as
  // the stone slows, which is why draws curl late and takeouts run true.
  const slowFactor = clamp(1.12 - speed / 540, 0.18, 1);
  let curlAccel = s.spin * 8.6 * slowFactor;
  if (sweeping) curlAccel *= PHYSICS.sweepCurlScale;
  s.vx += -uy * curlAccel * dt;
  s.vy += ux * curlAccel * dt;

  // Friction opposes travel; sweeping cuts it roughly in half.
  let friction = PHYSICS.friction;
  if (sweeping) friction *= PHYSICS.sweepFrictionScale;
  const newSpeed = Math.max(0, stoneSpeed(s) - friction * dt);
  const now = stoneSpeed(s) || 1;
  s.vx = (s.vx / now) * newSpeed;
  s.vy = (s.vy / now) * newSpeed;

  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.handleAngle += s.spin * dt * (0.55 + newSpeed / 420);
  s.moving = newSpeed > PHYSICS.stopSpeed;
  if (!s.moving) { s.vx = 0; s.vy = 0; }
}

/* Elastic collisions between equal-mass stones. Returns the hardest
   impact speed so the caller can clack and spark accordingly. */
function collideStones(stones, onHit) {
  let hardest = 0;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.active) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.active) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const minD = STONE_R * 2;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d, ny = dy / d;
      // Separate the overlap so stones never fuse.
      const push = (minD - d) / 2 + 0.05;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Exchange the normal components of velocity (equal masses),
      // keeping a little energy loss and a whisper of tangential drag.
      const avn = a.vx * nx + a.vy * ny;
      const bvn = b.vx * nx + b.vy * ny;
      const closing = avn - bvn;
      if (closing <= 0) continue;
      const e = PHYSICS.restitution;
      const aNew = (avn * (1 - e) + bvn * (1 + e)) / 2;
      const bNew = (bvn * (1 - e) + avn * (1 + e)) / 2;
      a.vx += (aNew - avn) * nx; a.vy += (aNew - avn) * ny;
      b.vx += (bNew - bvn) * nx; b.vy += (bNew - bvn) * ny;
      a.vx *= 0.995; a.vy *= 0.995; b.vx *= 0.995; b.vy *= 0.995;
      a.touched = true; b.touched = true;
      a.moving = stoneSpeed(a) > PHYSICS.stopSpeed;
      b.moving = stoneSpeed(b) > PHYSICS.stopSpeed;
      // A struck stone inherits a little rotation from the hit.
      b.spin = clamp(b.spin + (a.spin * 0.25), -1, 1);
      if (closing > hardest) hardest = closing;
      if (onHit) onHit(a, b, closing);
    }
  }
  return hardest;
}

/* Is this stone out of play where it lies? Side lines, back line, and
   the far hog line (unless it touched another stone on the way). */
function stoneOutOfPlay(s) {
  if (s.y < SHEET.topLine - STONE_R * 0.4 || s.y > SHEET.bottomLine + STONE_R * 0.4) return "side";
  if (s.x - STONE_R > SHEET.backX) return "back";
  if (s.x + STONE_R < SHEET.farHogX && !s.touched && s.delivered) return "hog";
  return null;
}

function cloneStones(stones) {
  return stones.map((s) => Object.assign({}, s));
}

/* Simulate a whole throw on clones: used by the aim guide (path dots and
   the ghost resting stone) and by the AI (trying candidate shots).
   Returns the path of the thrown stone and the final stone layout. */
function simulateThrow(stones, throwIndex, vx, vy, spin, sweeping, coarse) {
  const sim = cloneStones(stones);
  const thrown = sim[throwIndex];
  thrown.vx = vx; thrown.vy = vy; thrown.spin = spin;
  thrown.moving = true; thrown.delivered = true; thrown.active = true;
  const path = [{ x: thrown.x, y: thrown.y }];
  const dt = coarse ? 1 / 30 : 1 / 60;
  let contact = null;
  for (let step = 0; step < (coarse ? 30 : 60) * 14; step++) {
    let anyMoving = false;
    for (let i = 0; i < sim.length; i++) {
      const s = sim[i];
      if (!s.active || !s.moving) continue;
      anyMoving = true;
      stepStone(s, dt, sweeping && i === throwIndex && s.x > SHEET.nearHogX);
    }
    const hit = collideStones(sim, (a, b) => {
      if (!contact && (a === thrown || b === thrown)) {
        contact = { x: thrown.x, y: thrown.y };
      }
    });
    void hit;
    if (step % 4 === 0) path.push({ x: thrown.x, y: thrown.y });
    for (const s of sim) {
      if (s.active && !s.moving && s.delivered && stoneOutOfPlay(s)) s.active = false;
    }
    if (!anyMoving) break;
  }
  path.push({ x: thrown.x, y: thrown.y });
  return { path, stones: sim, contact, rest: { x: thrown.x, y: thrown.y } };
}

/* Who is counting right now, and how many? The team with the stone
   closest to the button scores one for each of its stones in the house
   that sits closer than the opponent's best. */
function countScore(stones) {
  const inPlay = stones.filter((s) => s.active && inHouse(s));
  if (!inPlay.length) return { team: -1, points: 0, counting: [] };
  const ranked = inPlay.slice().sort((a, b) => stoneDistToButton(a) - stoneDistToButton(b));
  const leader = ranked[0].team;
  const counting = [];
  for (const s of ranked) {
    if (s.team !== leader) break;
    counting.push(s);
  }
  return { team: leader, points: counting.length, counting };
}
