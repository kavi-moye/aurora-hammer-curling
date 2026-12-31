"use strict";
/* Aurora Hammer — shared constants for the sheet, stones and match.
   The sheet is drawn from above, hack on the left, house on the right,
   in a 1280x800 canvas. Distances are canvas pixels. */

const VIEW = { w: 1280, h: 800 };

const SHEET = {
  x: 64, y: 132, w: 1152, h: 512,        // ice slab including the boards
  topLine: 176, bottomLine: 600,          // side lines stones must stay inside
  hackX: 188,                             // delivery hack
  nearHogX: 318,
  farHogX: 664,                           // a stone stopping short of here is removed
  teeX: 1032, teeY: 388,                  // centre of the house (the button)
  backX: 1176,                            // back line behind the house
  centreY: 388
};

const HOUSE_RINGS = [
  { r: 112, fill: "#2f6fb4", name: "12-foot" },
  { r: 76,  fill: "#f4f8fb", name: "8-foot" },
  { r: 42,  fill: "#c73e4e", name: "4-foot" },
  { r: 15,  fill: "#f4f8fb", name: "button" }
];

const STONE_R = 17;
const STONES_PER_END = 8;                 // eight stones a side, like a real end
const MATCH_ENDS = 4;

const PHYSICS = {
  friction: 58,                           // px/s^2 of ice drag on a sliding stone
  sweepFrictionScale: 0.56,               // sweeping polishes the ice: far less drag
  sweepCurlScale: 0.45,                   // ... and holds the stone straighter
  restitution: 0.94,                      // granite on granite is lively
  stopSpeed: 7,                           // below this a stone is at rest
  minThrowSpeed: 168,
  maxThrowSpeed: 566
};

const TEAMS = [
  { id: 0, name: "YOU", short: "YOU", colour: "#d64550", dark: "#8e2430",
    glow: "rgba(214,69,80,0.55)", skip: "Skip Aurora" },
  { id: 1, name: "NORTH", short: "NTH", colour: "#f2b134", dark: "#9a6b12",
    glow: "rgba(242,177,52,0.55)", skip: "Skip Borealis" }
];

const DIFFICULTIES = [
  { label: "Club",    aiAngleError: 0.011, aiPowerError: 0.030, aiSweepSkill: 0.35 },
  { label: "League",  aiAngleError: 0.006, aiPowerError: 0.017, aiSweepSkill: 0.65 },
  { label: "Worlds",  aiAngleError: 0.0028, aiPowerError: 0.008, aiSweepSkill: 0.92 }
];

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function stoneDistToButton(s) { return Math.hypot(s.x - SHEET.teeX, s.y - SHEET.teeY); }
function inHouse(s) { return stoneDistToButton(s) <= HOUSE_RINGS[0].r + STONE_R; }

/* Deterministic little RNG so demo scenes and ice pebbling look the same
   on every load (and in every screenshot). */
function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
