"use strict";
/* Aurora Hammer — Skip Borealis, the AI opponent. It does not cheat with
   hidden numbers: it tries candidate deliveries through the same physics
   simulation the player's aim guide uses, scores the resulting house the
   way a skip reads it (shot rock, counters, guards, hammer pressure),
   then executes the winner with human error set by the difficulty. */

function evaluateHouse(stones, team, stonesLeft, hasHammer) {
  const foe = 1 - team;
  const score = countScore(stones);
  let value = 0;
  if (score.team === team) value += 26 + score.points * 17;
  if (score.team === foe) value -= 26 + score.points * 17;

  for (const s of stones) {
    if (!s.active) continue;
    const d = stoneDistToButton(s);
    if (inHouse(s)) {
      // Stones buried near the button are gold; edge stones are fragile.
      const worth = 13 * Math.max(0, 1 - d / (HOUSE_RINGS[0].r + STONE_R));
      value += s.team === team ? worth : -worth;
    } else if (s.x > SHEET.farHogX && s.x < SHEET.teeX - HOUSE_RINGS[0].r) {
      // A centre guard protects counters; an opponent's guard blocks us.
      const centrality = Math.max(0, 1 - Math.abs(s.y - SHEET.centreY) / 150);
      const guardWorth = (score.team === s.team ? 5.5 : 2.2) * centrality;
      value += s.team === team ? guardWorth : -guardWorth;
    }
  }
  // With the hammer, a blank or a single is fine; without it, forcing
  // one is a small win and giving up two is a disaster the terms above
  // already punish. Late in the end, protect what you have.
  if (hasHammer && score.team === -1) value += 3;
  if (!hasHammer && score.team === foe && score.points === 1) value += 4;
  if (stonesLeft <= 1 && score.team === team) value += 6;
  return value;
}

function chooseAiShot(G) {
  const team = G.turn;
  const throwIndex = G.stones.findIndex((s) => s.team === team && !s.delivered);
  const origin = G.stones[throwIndex];
  const diff = DIFFICULTIES[G.difficulty];
  const stonesLeftAfter = G.stones.filter((s) => s.team === team && !s.delivered).length - 1;
  const hasHammer = G.hammer === team;

  // Candidate lines: at the button, at each stone that matters, and at
  // guard spots — with three handles and a spread of weights around the
  // draw weight, so takeouts, freezes, taps and guards all get tried.
  const targets = [{ x: SHEET.teeX, y: SHEET.centreY }];
  const relevant = G.stones
    .filter((s) => s.active && s.delivered && s.x > SHEET.farHogX - 40)
    .sort((a, b) => stoneDistToButton(a) - stoneDistToButton(b))
    .slice(0, 5);
  for (const s of relevant) targets.push({ x: s.x, y: s.y });
  targets.push({ x: SHEET.teeX - 205, y: SHEET.centreY });
  targets.push({ x: SHEET.teeX - 170, y: SHEET.centreY - 52 });
  targets.push({ x: SHEET.teeX - 170, y: SHEET.centreY + 52 });

  const drawSpeed = Math.sqrt(2 * PHYSICS.friction * (SHEET.teeX - origin.x));
  const speeds = [];
  for (let f = 0.80; f <= 1.62; f += 0.068) speeds.push(drawSpeed * f);
  const spins = [-0.72, -0.38, 0, 0.38, 0.72];

  let best = null;
  for (const target of targets) {
    const baseAngle = Math.atan2(target.y - origin.y, target.x - origin.x);
    for (const angleOff of [-0.02, 0, 0.02]) {
      const angle = baseAngle + angleOff;
      for (const speed of speeds) {
        for (const spin of spins) {
          const vx = Math.cos(angle) * speed;
          const vy = Math.sin(angle) * speed;
          const sim = simulateThrow(G.stones, throwIndex, vx, vy, spin, false, true);
          let value = evaluateHouse(sim.stones, team, stonesLeftAfter, hasHammer);
          // Prefer shots that do not need perfect sweeping to work, and
          // break ties towards the calmer delivery.
          value -= Math.abs(spin) * 0.35;
          value -= Math.max(0, speed - drawSpeed * 1.35) * 0.004;
          if (!best || value > best.value) {
            best = { value, angle, speed, spin, target };
          }
        }
      }
    }
  }

  // Human error: the skip calls it, the thrower still has to throw it.
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  best.angle += gauss() * diff.aiAngleError;
  best.speed *= 1 + gauss() * diff.aiPowerError;
  best.spin = clamp(best.spin + gauss() * 0.08, -1, 1);
  best.sweepPlan = Math.random() < diff.aiSweepSkill;
  best.call = describeAiCall(best, drawSpeed);
  return best;
}

function describeAiCall(shot, drawSpeed) {
  const ratio = shot.speed / drawSpeed;
  if (ratio > 1.34) return "Takeout weight!";
  if (ratio > 1.16) return "Hit and roll…";
  if (ratio > 1.03) return "Draw to the button";
  if (ratio > 0.93) return "Soft draw, sweepers ready";
  return "Guard going up";
}
