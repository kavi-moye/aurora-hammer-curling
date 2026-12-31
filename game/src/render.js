"use strict";
/* Aurora Hammer — rendering. A top-down sheet under northern lights:
   pebbled ice with aurora reflections, the painted house, granite stones
   with coloured handles, brooms and the pale brush trail they leave,
   plus the scoreboard that always shows end, hammer and score. */

let iceCanvas = null;

function buildIceTexture() {
  iceCanvas = document.createElement("canvas");
  iceCanvas.width = VIEW.w; iceCanvas.height = VIEW.h;
  const c = iceCanvas.getContext("2d");
  const rng = makeRng(20261228);

  // Night sky / arena surround.
  const sky = c.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, "#0a1e3a"); sky.addColorStop(0.55, "#0d2a4a"); sky.addColorStop(1, "#071528");
  c.fillStyle = sky; c.fillRect(0, 0, VIEW.w, VIEW.h);

  // Aurora ribbons drifting over the arena roof.
  const ribbons = [
    { y: 26, amp: 16, colour: "rgba(64,255,190,0.20)", width: 30 },
    { y: 52, amp: 22, colour: "rgba(80,200,255,0.16)", width: 42 },
    { y: 12, amp: 11, colour: "rgba(190,120,255,0.13)", width: 20 }
  ];
  for (const r of ribbons) {
    c.beginPath();
    for (let x = -20; x <= VIEW.w + 20; x += 16) {
      const y = r.y + Math.sin(x / 190 + r.y) * r.amp + Math.sin(x / 63) * 4;
      if (x === -20) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = r.colour; c.lineWidth = r.width; c.lineCap = "round";
    c.shadowColor = r.colour; c.shadowBlur = 26;
    c.stroke(); c.shadowBlur = 0;
  }
  // Stars.
  c.fillStyle = "rgba(255,255,255,0.8)";
  for (let i = 0; i < 130; i++) {
    const x = rng() * VIEW.w, y = rng() * 118;
    c.globalAlpha = 0.25 + rng() * 0.75;
    c.fillRect(x, y, rng() < 0.12 ? 2.2 : 1.3, 1.3);
  }
  c.globalAlpha = 1;

  // The ice slab and its wooden boards.
  roundRect(c, SHEET.x - 14, SHEET.y - 14, SHEET.w + 28, SHEET.h + 28, 20);
  const board = c.createLinearGradient(0, SHEET.y - 14, 0, SHEET.y + SHEET.h + 14);
  board.addColorStop(0, "#5d4126"); board.addColorStop(0.5, "#7a5633"); board.addColorStop(1, "#4c341e");
  c.fillStyle = board; c.fill();
  c.strokeStyle = "rgba(255,220,170,0.35)"; c.lineWidth = 2; c.stroke();

  roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 12);
  const ice = c.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  ice.addColorStop(0, "#dceef7"); ice.addColorStop(0.45, "#eef7fc");
  ice.addColorStop(0.75, "#d7ecf6"); ice.addColorStop(1, "#c9e4f2");
  c.fillStyle = ice; c.fill();
  c.save();
  roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 12); c.clip();

  // Aurora light reflected in the ice, stronger towards the house.
  for (let i = 0; i < 7; i++) {
    const gx = SHEET.x + 130 + i * 155 + rng() * 60;
    const grad = c.createRadialGradient(gx, SHEET.y + 60 + rng() * 380, 8, gx, SHEET.centreY, 240);
    const tint = i % 3 === 0 ? "rgba(80,255,200,0.10)" : (i % 3 === 1 ? "rgba(90,190,255,0.10)" : "rgba(200,140,255,0.07)");
    grad.addColorStop(0, tint); grad.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = grad; c.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  }
  // Pebbled texture: thousands of tiny frozen droplets.
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.x + rng() * SHEET.w, y = SHEET.y + rng() * SHEET.h;
    c.fillStyle = rng() < 0.5 ? "rgba(255,255,255,0.5)" : "rgba(150,190,215,0.35)";
    c.beginPath(); c.arc(x, y, 0.7 + rng() * 1.1, 0, Math.PI * 2); c.fill();
  }
  // Old skate and broom scratches.
  c.strokeStyle = "rgba(160,200,225,0.35)"; c.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = SHEET.x + rng() * SHEET.w, y = SHEET.y + rng() * SHEET.h;
    const len = 26 + rng() * 130, ang = (rng() - 0.5) * 0.35;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); c.stroke();
  }
  c.restore();

  drawSheetMarkings(c);
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawSheetMarkings(c) {
  const line = (x1, y1, x2, y2, colour, width, dash) => {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = colour; c.lineWidth = width;
    c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
  };
  // Side lines and centre line.
  line(SHEET.x + 8, SHEET.topLine, SHEET.x + SHEET.w - 8, SHEET.topLine, "#3d7ab8", 3);
  line(SHEET.x + 8, SHEET.bottomLine, SHEET.x + SHEET.w - 8, SHEET.bottomLine, "#3d7ab8", 3);
  line(SHEET.x + 8, SHEET.centreY, SHEET.x + SHEET.w - 8, SHEET.centreY, "rgba(61,122,184,0.55)", 2, [14, 10]);
  // Hog lines (the far one decides whether a stone stays in play).
  line(SHEET.nearHogX, SHEET.topLine, SHEET.nearHogX, SHEET.bottomLine, "rgba(199,62,78,0.65)", 4);
  line(SHEET.farHogX, SHEET.topLine, SHEET.farHogX, SHEET.bottomLine, "#c73e4e", 5);
  // Tee line and back line.
  line(SHEET.teeX, SHEET.topLine, SHEET.teeX, SHEET.bottomLine, "rgba(61,122,184,0.7)", 3);
  line(SHEET.backX, SHEET.topLine, SHEET.backX, SHEET.bottomLine, "#3d7ab8", 4);
  // Hack: the foothold stones are delivered from.
  c.fillStyle = "#31465e";
  roundRect(c, SHEET.hackX - 26, SHEET.centreY - 30, 16, 60, 5); c.fill();
  c.fillStyle = "#16283d";
  roundRect(c, SHEET.hackX - 22, SHEET.centreY - 24, 8, 20, 3); c.fill();
  roundRect(c, SHEET.hackX - 22, SHEET.centreY + 4, 8, 20, 3); c.fill();

  // The house: concentric rings around the button.
  for (const ring of HOUSE_RINGS) {
    c.beginPath(); c.arc(SHEET.teeX, SHEET.teeY, ring.r, 0, Math.PI * 2);
    c.fillStyle = ring.fill; c.fill();
    c.strokeStyle = "rgba(30,70,110,0.45)"; c.lineWidth = 1.6; c.stroke();
  }
  c.beginPath(); c.arc(SHEET.teeX, SHEET.teeY, 4, 0, Math.PI * 2);
  c.fillStyle = "#31465e"; c.fill();

  // Painted labels a real sheet carries.
  c.fillStyle = "rgba(38,80,120,0.75)";
  c.font = "700 13px 'Segoe UI', system-ui, sans-serif";
  c.textAlign = "center";
  c.fillText("HOG LINE", SHEET.farHogX, SHEET.topLine - 10);
  c.fillText("TEE LINE", SHEET.teeX, SHEET.topLine - 10);
  c.fillText("BACK LINE", SHEET.backX - 6, SHEET.bottomLine + 24);
  c.fillText("HACK", SHEET.hackX - 18, SHEET.topLine - 10);
  c.fillText("THE HOUSE", SHEET.teeX, SHEET.bottomLine + 24);
}

function drawStone(c, s, opts) {
  opts = opts || {};
  const team = TEAMS[s.team];
  // Contact shadow.
  c.beginPath(); c.ellipse(s.x + 3, s.y + 5, STONE_R, STONE_R * 0.82, 0, 0, Math.PI * 2);
  c.fillStyle = "rgba(20,50,80,0.28)"; c.fill();
  if (opts.glow) {
    c.beginPath(); c.arc(s.x, s.y, STONE_R + 9, 0, Math.PI * 2);
    c.fillStyle = team.glow; c.fill();
  }
  // Granite body.
  const body = c.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, "#f2f5f7"); body.addColorStop(0.55, "#b9c4cc");
  body.addColorStop(0.85, "#7e8b94"); body.addColorStop(1, "#5b6770");
  c.beginPath(); c.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  c.fillStyle = body; c.fill();
  c.strokeStyle = "rgba(40,55,68,0.7)"; c.lineWidth = 1.4; c.stroke();
  // Running band.
  c.beginPath(); c.arc(s.x, s.y, STONE_R - 3.4, 0, Math.PI * 2);
  c.strokeStyle = "rgba(90,105,116,0.65)"; c.lineWidth = 2.2; c.stroke();
  // Coloured top and handle, rotating with the stone's spin.
  c.beginPath(); c.arc(s.x, s.y, STONE_R - 6.5, 0, Math.PI * 2);
  const top = c.createRadialGradient(s.x - 4, s.y - 5, 2, s.x, s.y, STONE_R - 5);
  top.addColorStop(0, team.colour); top.addColorStop(1, team.dark);
  c.fillStyle = top; c.fill();
  c.save();
  c.translate(s.x, s.y); c.rotate(s.handleAngle);
  c.fillStyle = "#26313c";
  roundRect(c, -2.6, -11.5, 5.2, 13, 2.6); c.fill();
  c.fillStyle = "#e8eef2";
  roundRect(c, -2.6, -11.5, 5.2, 4.6, 2.3); c.fill();
  c.beginPath(); c.arc(0, 0, 3.1, 0, Math.PI * 2);
  c.fillStyle = "#39434d"; c.fill();
  c.restore();
  if (opts.counting) {
    c.beginPath(); c.arc(s.x, s.y, STONE_R + 5.5, 0, Math.PI * 2);
    c.strokeStyle = "#ffd94d"; c.lineWidth = 3;
    c.setLineDash([7, 5]); c.stroke(); c.setLineDash([]);
  }
  if (opts.shotRock) {
    c.fillStyle = "#173a5e";
    c.font = "800 11px 'Segoe UI', system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText("SHOT ROCK", s.x, s.y - STONE_R - 10);
  }
}

/* The pale polished path the brooms leave behind a swept stone. */
function drawBrushTrail(c, G) {
  for (const mark of G.brushTrail) {
    const a = clamp(mark.life, 0, 1) * 0.5;
    c.beginPath();
    c.ellipse(mark.x, mark.y, 30, 13, mark.angle, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")";
    c.fill();
    c.strokeStyle = "rgba(120,190,225," + (a * 0.8).toFixed(3) + ")";
    c.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      const off = i * 5;
      const px = mark.x + Math.cos(mark.angle + Math.PI / 2) * off;
      const py = mark.y + Math.sin(mark.angle + Math.PI / 2) * off;
      c.beginPath();
      c.moveTo(px - Math.cos(mark.angle) * 24, py - Math.sin(mark.angle) * 24);
      c.lineTo(px + Math.cos(mark.angle) * 24, py + Math.sin(mark.angle) * 24);
      c.stroke();
    }
  }
}

/* Two sweepers working either side of the sliding stone, brooms down. */
function drawSweepers(c, G, t) {
  const s = G.slidingStone;
  if (!s || !G.sweepingNow) return;
  const speed = stoneSpeed(s);
  if (speed < 24) return;
  const ang = Math.atan2(s.vy, s.vx);
  const wiggle = Math.sin(t * 26) * 7;
  for (const side of [-1, 1]) {
    const bx = s.x + Math.cos(ang) * (STONE_R + 16) + Math.cos(ang + Math.PI / 2) * side * 20;
    const by = s.y + Math.sin(ang) * (STONE_R + 16) + Math.sin(ang + Math.PI / 2) * side * 20
               + wiggle * side * 0.4;
    // Broom head scrubbing the ice.
    c.save();
    c.translate(bx, by); c.rotate(ang + Math.PI / 2 + Math.sin(t * 26 + side) * 0.22);
    c.fillStyle = "rgba(20,50,80,0.25)";
    c.beginPath(); c.ellipse(2, 4, 20, 7, 0, 0, Math.PI * 2); c.fill();
    const head = c.createLinearGradient(-20, 0, 20, 0);
    head.addColorStop(0, "#1d7a8c"); head.addColorStop(0.5, "#35b6c9"); head.addColorStop(1, "#1d7a8c");
    c.fillStyle = head;
    roundRect(c, -20, -6, 40, 12, 5); c.fill();
    c.strokeStyle = "rgba(10,60,75,0.8)"; c.lineWidth = 1.4; c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      c.beginPath(); c.moveTo(i * 5, 6); c.lineTo(i * 5 + Math.sin(t * 30 + i) * 2, 11); c.stroke();
    }
    c.restore();
    // Handle up to the sweeper's hands, and a simple top-down skater.
    const hx = bx - Math.cos(ang) * 34 + Math.cos(ang + Math.PI / 2) * side * 16;
    const hy = by - Math.sin(ang) * 34 + Math.sin(ang + Math.PI / 2) * side * 16;
    c.beginPath(); c.moveTo(bx, by); c.lineTo(hx, hy);
    c.strokeStyle = "#8a5a2b"; c.lineWidth = 4; c.lineCap = "round"; c.stroke();
    c.beginPath(); c.arc(hx, hy, 10, 0, Math.PI * 2);
    c.fillStyle = TEAMS[s.team].colour; c.fill();
    c.strokeStyle = "rgba(20,30,45,0.6)"; c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.arc(hx, hy, 5.2, 0, Math.PI * 2);
    c.fillStyle = "#f3c9a2"; c.fill();
  }
  // Ice spray kicked up by the brooms.
  const rng = makeRng(Math.floor(t * 24) * 7919 + 13);
  c.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 26; i++) {
    const px = s.x + Math.cos(ang) * (STONE_R + 6 + rng() * 34) + (rng() - 0.5) * 56;
    const py = s.y + Math.sin(ang) * (STONE_R + 6 + rng() * 34) + (rng() - 0.5) * 56;
    c.beginPath(); c.arc(px, py, 0.9 + rng() * 1.8, 0, Math.PI * 2); c.fill();
  }
}

function drawAimGuide(c, G) {
  if (!G.aimPath || !G.aimPath.length) return;
  const team = TEAMS[G.turn];
  for (let i = 2; i < G.aimPath.length; i++) {
    const p = G.aimPath[i];
    const fade = 1 - i / G.aimPath.length;
    c.beginPath(); c.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
    c.fillStyle = team.colour;
    c.globalAlpha = 0.18 + fade * 0.62;
    c.fill();
  }
  c.globalAlpha = 1;
  if (G.aimRest) {
    c.beginPath(); c.arc(G.aimRest.x, G.aimRest.y, STONE_R, 0, Math.PI * 2);
    c.strokeStyle = team.colour; c.lineWidth = 2.4;
    c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
    c.fillStyle = "rgba(23,58,94,0.85)";
    c.font = "700 12px 'Segoe UI', system-ui, sans-serif";
    c.textAlign = "center";
    c.fillText(G.aimContact ? "CONTACT" : "RESTS HERE", G.aimRest.x, G.aimRest.y - STONE_R - 8);
  }
}

function drawHammerIcon(c, x, y, scale, colour) {
  c.save();
  c.translate(x, y); c.rotate(-0.6); c.scale(scale, scale);
  c.fillStyle = "#8a5a2b";
  roundRect(c, -2.2, -2, 4.4, 17, 2); c.fill();
  c.fillStyle = colour;
  roundRect(c, -10, -11, 20, 10, 3); c.fill();
  c.fillStyle = "rgba(255,255,255,0.35)";
  roundRect(c, -10, -11, 20, 3.6, 1.8); c.fill();
  c.restore();
}

function drawScoreboard(c, G) {
  // Title block.
  c.textAlign = "left";
  c.fillStyle = "#eaf6ff";
  c.font = "800 34px Georgia, 'Times New Roman', serif";
  c.fillText("AURORA HAMMER", 36, 52);
  c.font = "600 14.5px 'Segoe UI', system-ui, sans-serif";
  c.fillStyle = "#9fd8c9";
  c.fillText("Curling under the northern lights — you vs Skip Borealis", 38, 76);

  // End / hammer / difficulty pill.
  const endLabel = G.end > MATCH_ENDS ? "EXTRA END" : "END " + G.end + " OF " + MATCH_ENDS;
  roundRect(c, 36, 88, 330, 34, 17);
  c.fillStyle = "rgba(10,32,58,0.82)"; c.fill();
  c.strokeStyle = "rgba(120,220,200,0.55)"; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = "#ffffff";
  c.font = "800 17px 'Segoe UI', system-ui, sans-serif";
  c.fillText(endLabel, 56, 111);
  drawHammerIcon(c, 196, 106, 0.95, TEAMS[G.hammer].colour);
  c.font = "700 14.5px 'Segoe UI', system-ui, sans-serif";
  c.fillStyle = TEAMS[G.hammer].colour === "#f2b134" ? "#ffd166" : "#ff9aa5";
  c.fillText("HAMMER: " + TEAMS[G.hammer].name, 214, 111);

  // Score table: one column per end plus the running total.
  const tx = 760, ty = 22, colW = 46, rowH = 30;
  const cols = Math.max(MATCH_ENDS, G.end);
  const tableW = 92 + colW * cols + 58;
  roundRect(c, tx - 14, ty - 8, tableW + 28, rowH * 3 + 22, 12);
  c.fillStyle = "rgba(8,26,48,0.88)"; c.fill();
  c.strokeStyle = "rgba(140,210,255,0.45)"; c.lineWidth = 1.6; c.stroke();
  c.textAlign = "center";
  c.font = "700 13px 'Segoe UI', system-ui, sans-serif";
  c.fillStyle = "#9fc7e8";
  c.fillText("SCORE", tx + 40, ty + 18);
  for (let e = 1; e <= cols; e++) {
    const cx = tx + 92 + (e - 1) * colW + colW / 2;
    c.fillStyle = e === G.end ? "#ffd94d" : "#9fc7e8";
    c.fillText(e > MATCH_ENDS ? "EX" : String(e), cx, ty + 18);
  }
  c.fillStyle = "#ffffff";
  c.fillText("TOTAL", tx + 92 + cols * colW + 29, ty + 18);
  for (let team = 0; team < 2; team++) {
    const ry = ty + rowH + team * rowH;
    if (G.turn === team && G.phase !== "matchOver") {
      roundRect(c, tx - 6, ry + 2, tableW + 12, rowH - 3, 8);
      c.fillStyle = "rgba(255,255,255,0.10)"; c.fill();
    }
    c.beginPath(); c.arc(tx + 14, ry + rowH / 2 + 2, 8, 0, Math.PI * 2);
    c.fillStyle = TEAMS[team].colour; c.fill();
    c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 1.4; c.stroke();
    c.textAlign = "left";
    c.font = "800 16px 'Segoe UI', system-ui, sans-serif";
    c.fillStyle = "#ffffff";
    c.fillText(TEAMS[team].name, tx + 28, ry + rowH / 2 + 8);
    c.textAlign = "center";
    c.font = "700 16px 'Segoe UI', system-ui, sans-serif";
    for (let e = 1; e <= cols; e++) {
      const cx = tx + 92 + (e - 1) * colW + colW / 2;
      const v = G.endScores[e - 1] ? G.endScores[e - 1][team] : null;
      c.fillStyle = v ? "#ffd94d" : "rgba(200,225,245,0.55)";
      c.fillText(v === null ? "·" : String(v), cx, ry + rowH / 2 + 8);
    }
    c.font = "800 21px 'Segoe UI', system-ui, sans-serif";
    c.fillStyle = "#ffffff";
    c.fillText(String(G.totals[team]), tx + 92 + cols * colW + 29, ry + rowH / 2 + 9);
    if (G.hammer === team) drawHammerIcon(c, tx + 82, ry + rowH / 2 + 4, 0.8, TEAMS[team].colour);
  }
}

function drawStonesRemaining(c, G) {
  for (let team = 0; team < 2; team++) {
    const left = G.stones.filter((s) => s.team === team && !s.delivered).length;
    const y = team === 0 ? SHEET.y + 26 : SHEET.y + SHEET.h - 26;
    c.textAlign = "left";
    c.font = "800 13px 'Segoe UI', system-ui, sans-serif";
    c.fillStyle = "rgba(23,58,94,0.9)";
    c.fillText(TEAMS[team].name + " STONES", SHEET.x + 18, y + 4);
    for (let i = 0; i < STONES_PER_END; i++) {
      const x = SHEET.x + 156 + i * 30;
      c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2);
      if (i < left) {
        const g = c.createRadialGradient(x - 3, y - 4, 2, x, y, 12);
        g.addColorStop(0, "#ffffff"); g.addColorStop(0.6, "#c3ced6"); g.addColorStop(1, "#7e8b94");
        c.fillStyle = g; c.fill();
        c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2);
        c.fillStyle = TEAMS[team].colour; c.fill();
      } else {
        c.fillStyle = "rgba(120,160,190,0.25)"; c.fill();
      }
      c.strokeStyle = "rgba(40,80,115,0.5)"; c.lineWidth = 1.2;
      c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.stroke();
    }
  }
}

function drawControlsBar(c, G) {
  roundRect(c, 36, 676, VIEW.w - 72, 104, 14);
  c.fillStyle = "rgba(8,26,48,0.90)"; c.fill();
  c.strokeStyle = "rgba(140,210,255,0.4)"; c.lineWidth = 1.6; c.stroke();

  c.textAlign = "left";
  c.fillStyle = "#ffd94d";
  c.font = "800 19px 'Segoe UI', system-ui, sans-serif";
  c.fillText(G.banner, 60, 708);
  c.fillStyle = "#cfe9fa";
  c.font = "600 14.5px 'Segoe UI', system-ui, sans-serif";
  c.fillText(G.hint, 60, 734);
  c.fillStyle = "rgba(170,210,240,0.85)";
  c.font = "600 13.5px 'Segoe UI', system-ui, sans-serif";
  c.fillText("Mouse aim · hold Click/Space: charge, release: deliver · Q/E/wheel: handle · sweep: hold or wiggle", 60, 760);

  // Power meter with named weights, while aiming or charging.
  const mx = 880, my = 692, mw = 330;
  c.fillStyle = "#9fc7e8";
  c.font = "800 12.5px 'Segoe UI', system-ui, sans-serif";
  c.fillText("WEIGHT", mx, my - 2);
  roundRect(c, mx, my + 6, mw, 18, 9);
  c.fillStyle = "rgba(255,255,255,0.14)"; c.fill();
  const power = clamp(G.displayPower, 0, 1);
  if (power > 0.005) {
    const grad = c.createLinearGradient(mx, 0, mx + mw, 0);
    grad.addColorStop(0, "#35b6c9"); grad.addColorStop(0.45, "#7ee08a");
    grad.addColorStop(0.72, "#ffd94d"); grad.addColorStop(1, "#e5484d");
    roundRect(c, mx, my + 6, Math.max(18, mw * power), 18, 9);
    c.fillStyle = grad; c.fill();
  }
  c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 1.2;
  roundRect(c, mx, my + 6, mw, 18, 9); c.stroke();
  const zones = [[0.24, "GUARD"], [0.40, "DRAW"], [0.58, "TEE"], [0.80, "TAKEOUT"]];
  c.textAlign = "center";
  c.font = "700 11px 'Segoe UI', system-ui, sans-serif";
  for (const [at, label] of zones) {
    const zx = mx + mw * at;
    c.strokeStyle = "rgba(255,255,255,0.55)";
    c.beginPath(); c.moveTo(zx, my + 4); c.lineTo(zx, my + 26); c.stroke();
    c.fillStyle = "#cfe9fa";
    c.fillText(label, zx, my + 42);
  }
  // Handle / curl indicator.
  c.textAlign = "left";
  c.fillStyle = "#9fc7e8";
  c.font = "800 12.5px 'Segoe UI', system-ui, sans-serif";
  c.fillText("HANDLE", mx, my + 66);
  const spin = G.displaySpin;
  c.strokeStyle = "rgba(255,255,255,0.4)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(mx + 62, my + 62); c.lineTo(mx + 62 + mw - 196, my + 62); c.stroke();
  const sx = mx + 62 + (spin * 0.5 + 0.5) * (mw - 196);
  c.beginPath(); c.arc(sx, my + 62, 8, 0, Math.PI * 2);
  c.fillStyle = TEAMS[G.turn].colour; c.fill();
  c.strokeStyle = "#ffffff"; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = "#cfe9fa";
  c.font = "700 12px 'Segoe UI', system-ui, sans-serif";
  const spinLabel = Math.abs(spin) < 0.12 ? "straight"
    : (spin > 0 ? "in-turn ↷ right" : "out-turn ↶ left");
  c.textAlign = "right";
  c.fillText(spinLabel, mx + mw, my + 66);
  c.textAlign = "left";
}

function drawOverlay(c, G) {
  if (!G.overlay) return;
  c.fillStyle = "rgba(5,16,34,0.55)";
  c.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 640, h = G.overlay.lines.length * 30 + 150;
  const x = (VIEW.w - w) / 2, y = (VIEW.h - h) / 2 - 30;
  roundRect(c, x, y, w, h, 18);
  const panel = c.createLinearGradient(x, y, x, y + h);
  panel.addColorStop(0, "rgba(14,44,78,0.97)"); panel.addColorStop(1, "rgba(8,26,52,0.97)");
  c.fillStyle = panel; c.fill();
  c.strokeStyle = "rgba(120,230,200,0.7)"; c.lineWidth = 2.2; c.stroke();
  c.textAlign = "center";
  c.fillStyle = "#ffd94d";
  c.font = "800 36px Georgia, 'Times New Roman', serif";
  c.fillText(G.overlay.title, VIEW.w / 2, y + 58);
  c.font = "600 18px 'Segoe UI', system-ui, sans-serif";
  c.fillStyle = "#e6f4ff";
  G.overlay.lines.forEach((line, i) => c.fillText(line, VIEW.w / 2, y + 102 + i * 30));
  c.fillStyle = "#9fd8c9";
  c.font = "700 15px 'Segoe UI', system-ui, sans-serif";
  c.fillText(G.overlay.prompt, VIEW.w / 2, y + h - 26);
}

function drawParticles(c, G) {
  for (const p of G.particles) {
    c.globalAlpha = clamp(p.life, 0, 1);
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fillStyle = p.colour; c.fill();
  }
  c.globalAlpha = 1;
}

function drawGame(c, G, t) {
  if (!iceCanvas) buildIceTexture();
  c.drawImage(iceCanvas, 0, 0);
  drawBrushTrail(c, G);
  if (G.phase === "aim" || G.phase === "aiAim" || G.phase === "charge") drawAimGuide(c, G);

  const counting = new Set(G.countingNow.map((s) => s));
  const shotRock = G.countingNow.length ? G.countingNow[0] : null;
  const ordered = G.stones.filter((s) => s.active && s.delivered)
    .sort((a, b) => a.y - b.y);
  for (const s of ordered) {
    drawStone(c, s, {
      counting: counting.has(s) && G.phase !== "slide",
      shotRock: s === shotRock && G.phase !== "slide",
      glow: s === G.slidingStone
    });
  }
  // The stone on the hack, waiting to be delivered.
  if ((G.phase === "aim" || G.phase === "charge" || G.phase === "aiAim") && G.nextStone) {
    drawStone(c, G.nextStone, { glow: true });
    const pulse = 1 + Math.sin(t * 4) * 0.08;
    c.beginPath(); c.arc(G.nextStone.x, G.nextStone.y, (STONE_R + 12) * pulse, 0, Math.PI * 2);
    c.strokeStyle = TEAMS[G.turn].colour; c.lineWidth = 2.4;
    c.globalAlpha = 0.75; c.stroke(); c.globalAlpha = 1;
  }
  drawSweepers(c, G, t);
  drawParticles(c, G);
  drawStonesRemaining(c, G);
  drawScoreboard(c, G);
  drawControlsBar(c, G);
  drawOverlay(c, G);
}
