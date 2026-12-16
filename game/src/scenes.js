// scenes.js — the three hand-drawn scenes of Night Catch.
// One job: draw each scene twice (left panel = state A, right panel = state B).
// Every scene is 600x420 in its own coordinates. `changed` is a Set of the
// difference indices drawn in their altered state. Decorative details use a
// fixed seed so both panels match exactly except for the 8 differences.

import { mulberry32, circle, gull, star, vgrad } from './util.js';

const W = 600;
const H = 420;

// ---------------------------------------------------------------------------
// Shared painters
// ---------------------------------------------------------------------------

function drawCloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 28 * s, y + 4 * s, 26 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 28 * s, y + 4 * s, 28 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStars(ctx, seed, count, yMax) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < count; i++) {
    const x = 20 + rnd() * (W - 40);
    const y = 12 + rnd() * yMax;
    const r = 0.8 + rnd() * 1.4;
    ctx.globalAlpha = 0.45 + rnd() * 0.55;
    circle(ctx, x, y, r);
  }
  ctx.globalAlpha = 1;
}

function drawSea(ctx, y0, top, bottom, sparkleSeed) {
  ctx.fillStyle = vgrad(ctx, 0, y0, H - y0, top, bottom);
  ctx.fillRect(0, y0, W, H - y0);
  const rnd = mulberry32(sparkleSeed);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const y = y0 + 14 + rnd() * (H - y0 - 24);
    const x = rnd() * W;
    const len = 24 + rnd() * 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
}

function drawWoodenBoat(ctx, cx, waterY, hullColor, cabinColor, scale = 1) {
  ctx.save();
  ctx.translate(cx, waterY);
  ctx.scale(scale, scale);
  // Hull
  ctx.fillStyle = hullColor;
  ctx.beginPath();
  ctx.moveTo(-95, -6);
  ctx.lineTo(95, -6);
  ctx.lineTo(70, 26);
  ctx.lineTo(-70, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-95, -6, 190, 5);
  // Cabin
  ctx.fillStyle = cabinColor;
  ctx.fillRect(-42, -46, 84, 40);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(-30, -38, 20, 16);
  ctx.fillRect(8, -38, 20, 16);
  // Mast
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-3, -118, 6, 76);
  ctx.restore();
}

function drawCrate(ctx, x, y, s, color = '#9a6b3f') {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 34 * s, 34 * s);
  ctx.strokeStyle = '#5f3f1e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 34 * s, 34 * s);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 34 * s, y + 34 * s);
  ctx.moveTo(x + 34 * s, y);
  ctx.lineTo(x, y + 34 * s);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Scene 1 — Dermaga Senja (sunset pier)
// Differences:
//  0 lantern flame lit / unlit        4 flag red / teal
//  1 gulls 3 / 2                      5 fish in the net present / absent
//  2 crates 3 / 2                     6 sun clear / half-covered by cloud
//  3 rope coil present / absent       7 bucket present / absent
// ---------------------------------------------------------------------------

function drawPier(ctx, changed) {
  // Sky — sunset gradient.
  ctx.fillStyle = vgrad(ctx, 0, 0, 250, '#2c1a4d', '#ff7e47');
  ctx.fillRect(0, 0, W, 250);
  ctx.fillStyle = vgrad(ctx, 0, 250, 170, '#ff9a5c', '#3d1e5e');
  ctx.fillRect(0, 250, W, 170);

  // Sun (diff 6: a cloud slides over it in state B).
  ctx.fillStyle = '#ffd97a';
  circle(ctx, 450, 140, 34);
  ctx.fillStyle = 'rgba(255,217,122,0.25)';
  circle(ctx, 450, 140, 48);
  if (changed.has(6)) drawCloud(ctx, 438, 128, 0.9, '#e8b48f');

  // Clouds and gulls (diff 1: the gull at 480,75 is missing in state B).
  drawCloud(ctx, 110, 62, 1, 'rgba(255,190,150,0.85)');
  drawCloud(ctx, 310, 44, 0.8, 'rgba(255,190,150,0.7)');
  ctx.strokeStyle = '#2c1a4d';
  ctx.lineWidth = 2;
  gull(ctx, 170, 82, 11);
  gull(ctx, 262, 58, 10);
  if (!changed.has(1)) gull(ctx, 480, 75, 11);

  // Sea with the sun's reflection path.
  drawSea(ctx, 250, '#7a3d6e', '#2c1a4d', 11);
  ctx.fillStyle = 'rgba(255,190,110,0.35)';
  for (let i = 0; i < 5; i++) {
    const y = 330 + i * 18;
    const w = 70 - i * 8;
    ctx.fillRect(450 - w / 2, y, w, 5);
  }

  // Fishing boat moored on the right.
  drawWoodenBoat(ctx, 430, 300, '#7c4a21', '#f2e3c6', 0.92);
  // Flag on the mast (diff 4: red / teal).
  ctx.fillStyle = changed.has(4) ? '#2fa8a0' : '#e23b3b';
  ctx.beginPath();
  ctx.moveTo(432, 192);
  ctx.lineTo(466, 200);
  ctx.lineTo(432, 210);
  ctx.closePath();
  ctx.fill();

  // Wooden pier deck, bottom-left.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.moveTo(0, 336);
  ctx.lineTo(330, 336);
  ctx.lineTo(296, 420);
  ctx.lineTo(0, 420);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a2c14';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const x0 = 52 * i;
    ctx.beginPath();
    ctx.moveTo(x0, 336);
    ctx.lineTo(x0 - 26, 420);
    ctx.stroke();
  }
  // Pier posts.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(18, 320, 12, 100);
  ctx.fillRect(300, 320, 12, 100);

  // Lantern post + lantern (diff 0: flame lit / unlit).
  ctx.fillStyle = '#3a2410';
  ctx.fillRect(76, 196, 8, 144);
  ctx.fillStyle = '#2c1a4d';
  ctx.beginPath();
  ctx.moveTo(60, 200);
  ctx.lineTo(100, 200);
  ctx.lineTo(94, 178);
  ctx.lineTo(66, 178);
  ctx.closePath();
  ctx.fill();
  if (!changed.has(0)) {
    ctx.fillStyle = 'rgba(255,200,90,0.35)';
    circle(ctx, 80, 192, 26);
    ctx.fillStyle = '#ffd76a';
    circle(ctx, 80, 192, 8);
  } else {
    ctx.fillStyle = '#3a3a3a';
    circle(ctx, 80, 192, 7);
  }

  // Crates (diff 2: the top crate is missing in state B).
  drawCrate(ctx, 246, 302, 1);
  drawCrate(ctx, 282, 302, 1);
  if (!changed.has(2)) drawCrate(ctx, 264, 268, 1, '#a87a48');

  // Fishing net draped on the pier edge (diff 5: a fish in it or not).
  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(176 + i * 12, 330);
    ctx.lineTo(168 + i * 12, 366);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(168 + i * 12, 330);
    ctx.lineTo(180 + i * 12, 366);
    ctx.stroke();
  }
  if (!changed.has(5)) {
    ctx.fillStyle = '#c7d8e8';
    ctx.beginPath();
    ctx.ellipse(196, 352, 12, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(206, 348);
    ctx.lineTo(216, 342);
    ctx.lineTo(216, 356);
    ctx.closePath();
    ctx.fill();
  }

  // Rope coil (diff 3: present / absent).
  if (!changed.has(3)) {
    ctx.strokeStyle = '#d9b380';
    ctx.lineWidth = 4;
    circle(ctx, 150, 384, 16);
    ctx.strokeStyle = '#b98d55';
    ctx.lineWidth = 2;
    circle(ctx, 150, 384, 9);
  }

  // Bucket (diff 7: present / absent).
  if (!changed.has(7)) {
    ctx.fillStyle = '#3f6fb5';
    ctx.beginPath();
    ctx.moveTo(36, 388);
    ctx.lineTo(62, 388);
    ctx.lineTo(58, 412);
    ctx.lineTo(40, 412);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2c4f82';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(49, 388, 10, Math.PI, 0);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Scene 2 — Tengah Laut Malam (open sea at night)
// Differences:
//  0 moon full / crescent            4 whitecap wave present / absent
//  1 star near the moon 3 / 2        5 buoy red / yellow
//  2 cabin lamp lit / dark           6 jumping fish present / absent
//  3 fishing rod present / absent    7 cloud present / absent
// ---------------------------------------------------------------------------

function drawNightSea(ctx, changed) {
  // Night sky.
  ctx.fillStyle = vgrad(ctx, 0, 0, 270, '#060a24', '#14224e');
  ctx.fillRect(0, 0, W, 270);
  drawStars(ctx, 42, 90, 200);

  // Moon (diff 0: full / crescent).
  ctx.fillStyle = 'rgba(240,240,210,0.22)';
  circle(ctx, 480, 82, 42);
  ctx.fillStyle = '#f2eed2';
  circle(ctx, 480, 82, 28);
  if (changed.has(0)) {
    ctx.fillStyle = '#0a1233';
    circle(ctx, 492, 74, 25);
  }

  // Star cluster near the moon (diff 1: one star missing in state B).
  ctx.fillStyle = '#ffffff';
  star(ctx, 424, 52, 4);
  star(ctx, 446, 66, 3.4);
  if (!changed.has(1)) star(ctx, 430, 88, 3.8);

  // Cloud (diff 7: present / absent).
  if (!changed.has(7)) drawCloud(ctx, 150, 92, 1.1, 'rgba(90,110,170,0.55)');
  drawCloud(ctx, 330, 58, 0.8, 'rgba(90,110,170,0.45)');

  // Sea + moon reflection.
  drawSea(ctx, 270, '#0e1c44', '#050914', 77);
  ctx.fillStyle = 'rgba(240,238,210,0.28)';
  for (let i = 0; i < 6; i++) {
    const y = 278 + i * 22;
    const w = 70 - i * 7;
    ctx.fillRect(480 - w / 2, y, w, 4);
  }

  // Whitecap wave (diff 4: present / absent).
  if (!changed.has(4)) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(96, 362);
    ctx.quadraticCurveTo(112, 348, 128, 360);
    ctx.quadraticCurveTo(142, 372, 158, 360);
    ctx.stroke();
  }

  // Buoy (diff 5: red / yellow).
  ctx.fillStyle = changed.has(5) ? '#f2c230' : '#d8382c';
  ctx.beginPath();
  ctx.moveTo(516, 322);
  ctx.lineTo(540, 322);
  ctx.lineTo(534, 348);
  ctx.lineTo(522, 348);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(518, 332, 20, 6);
  ctx.fillStyle = '#222';
  ctx.fillRect(526, 312, 4, 10);

  // Jumping fish (diff 6: present / absent).
  if (!changed.has(6)) {
    ctx.strokeStyle = 'rgba(200,220,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(168, 348);
    ctx.quadraticCurveTo(190, 318, 214, 346);
    ctx.stroke();
    ctx.fillStyle = '#c7d8e8';
    ctx.beginPath();
    ctx.ellipse(192, 322, 13, 6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(203, 318);
    ctx.lineTo(214, 311);
    ctx.lineTo(213, 324);
    ctx.closePath();
    ctx.fill();
  }

  // Boat.
  drawWoodenBoat(ctx, 300, 312, '#5d3a1a', '#e8d9b0', 1);
  // Cabin lamp (diff 2: lit window / dark window).
  ctx.fillStyle = changed.has(2) ? '#1c1c22' : '#ffd76a';
  ctx.fillRect(270, 274, 20, 16);
  if (!changed.has(2)) {
    ctx.fillStyle = 'rgba(255,215,106,0.3)';
    circle(ctx, 280, 282, 22);
  }
  // Fishing rod (diff 3: present / absent).
  if (!changed.has(3)) {
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(392, 292);
    ctx.quadraticCurveTo(440, 250, 452, 196);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,220,220,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(452, 196);
    ctx.lineTo(452, 300);
    ctx.stroke();
    ctx.fillStyle = '#d8382c';
    circle(ctx, 452, 302, 4);
  }
}

// ---------------------------------------------------------------------------
// Scene 3 — Pelabuhan Pagi (dawn harbor)
// Differences:
//  0 lighthouse beam on / off        4 anchor present / absent
//  1 flag on the building present / absent
//  2 windows lit 3 / 2               5 small boat stripe red / blue
//  3 gulls 3 / 2                     6 sun rays 8 / 6
//                                     7 dock crate present / absent
// ---------------------------------------------------------------------------

function drawHarbor(ctx, changed) {
  // Dawn sky.
  ctx.fillStyle = vgrad(ctx, 0, 0, 240, '#f7b267', '#f4845f');
  ctx.fillRect(0, 0, W, 240);
  ctx.fillStyle = vgrad(ctx, 0, 240, 180, '#f4845f', '#7e9cc6');
  ctx.fillRect(0, 240, W, 180);

  // Rising sun with rays (diff 6: 8 rays / 6 rays).
  ctx.fillStyle = '#ffe9a8';
  circle(ctx, 120, 158, 30);
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 4;
  const rayCount = changed.has(6) ? 6 : 8;
  for (let i = 0; i < rayCount; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(120 + Math.cos(a) * 38, 158 + Math.sin(a) * 38);
    ctx.lineTo(120 + Math.cos(a) * 52, 158 + Math.sin(a) * 52);
    ctx.stroke();
  }

  // Clouds and gulls (diff 3: the gull at 320,64 is missing in state B).
  drawCloud(ctx, 300, 70, 1, 'rgba(255,230,200,0.8)');
  drawCloud(ctx, 470, 110, 0.8, 'rgba(255,230,200,0.65)');
  ctx.strokeStyle = '#5a3a3a';
  ctx.lineWidth = 2;
  gull(ctx, 210, 84, 10);
  gull(ctx, 268, 58, 9);
  if (!changed.has(3)) gull(ctx, 320, 64, 10);

  // Sea.
  drawSea(ctx, 240, '#8fa8c8', '#40587a', 99);
  ctx.fillStyle = 'rgba(255,220,150,0.3)';
  for (let i = 0; i < 5; i++) {
    const y = 250 + i * 24;
    ctx.fillRect(120 - 40 + i * 6, y, 80 - i * 8, 4);
  }

  // Harbor building with windows (diff 2: 3 lit windows / 2 lit).
  ctx.fillStyle = '#e8dcc8';
  ctx.fillRect(36, 252, 130, 88);
  ctx.fillStyle = '#b0563a';
  ctx.fillRect(36, 252, 130, 12);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(52, 278, 18, 20);
  ctx.fillRect(86, 278, 18, 20);
  ctx.fillStyle = changed.has(2) ? '#3a3a44' : '#ffd76a';
  ctx.fillRect(120, 278, 18, 20);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(84, 306, 24, 34);
  // Flag on the building (diff 1: present / absent).
  if (!changed.has(1)) {
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(168, 252);
    ctx.lineTo(168, 216);
    ctx.stroke();
    ctx.fillStyle = '#2fa8a0';
    ctx.beginPath();
    ctx.moveTo(168, 216);
    ctx.lineTo(196, 223);
    ctx.lineTo(168, 231);
    ctx.closePath();
    ctx.fill();
  }

  // Lighthouse (diff 0: beam on / off).
  ctx.fillStyle = '#f2ede2';
  ctx.beginPath();
  ctx.moveTo(492, 300);
  ctx.lineTo(500, 120);
  ctx.lineTo(524, 120);
  ctx.lineTo(532, 300);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(497, 176, 30, 22);
  ctx.fillRect(500, 238, 24, 22);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(496, 100, 32, 22);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(504, 106, 16, 10);
  if (!changed.has(0)) {
    ctx.fillStyle = 'rgba(255,233,168,0.28)';
    ctx.beginPath();
    ctx.moveTo(496, 111);
    ctx.lineTo(330, 66);
    ctx.lineTo(330, 158);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,233,168,0.35)';
    circle(ctx, 512, 111, 26);
  }

  // Small boat with a stripe (diff 5: red / blue stripe).
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.moveTo(228, 318);
  ctx.lineTo(312, 318);
  ctx.lineTo(292, 342);
  ctx.lineTo(248, 342);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = changed.has(5) ? '#2f6fb5' : '#c0392b';
  ctx.fillRect(232, 322, 76, 6);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(268, 268, 4, 50);
  ctx.fillStyle = '#f2ede2';
  ctx.beginPath();
  ctx.moveTo(272, 270);
  ctx.lineTo(296, 282);
  ctx.lineTo(272, 292);
  ctx.closePath();
  ctx.fill();

  // Second boat, far side.
  ctx.fillStyle = '#7c5a2e';
  ctx.beginPath();
  ctx.moveTo(380, 330);
  ctx.lineTo(440, 330);
  ctx.lineTo(428, 348);
  ctx.lineTo(392, 348);
  ctx.closePath();
  ctx.fill();

  // Dock along the bottom (diff 7: crate present / absent; diff 4: anchor).
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(0, 368, W, 52);
  ctx.strokeStyle = '#4a2c14';
  ctx.lineWidth = 2;
  for (let x = 30; x < W; x += 62) {
    ctx.beginPath();
    ctx.moveTo(x, 368);
    ctx.lineTo(x, 420);
    ctx.stroke();
  }
  if (!changed.has(7)) drawCrate(ctx, 420, 376, 0.9);
  // Anchor (diff 4: present / absent).
  if (!changed.has(4)) {
    ctx.strokeStyle = '#2c2c34';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(96, 392, 10, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(96, 382);
    ctx.lineTo(96, 402);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(86, 388);
    ctx.lineTo(106, 388);
    ctx.stroke();
    circle(ctx, 96, 380, 3);
  }
  // Rope coil on the dock.
  ctx.strokeStyle = '#d9b380';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(560, 396, 13, 0, Math.PI * 2);
  ctx.stroke();
}

export { drawPier, drawNightSea, drawHarbor };

// ---------------------------------------------------------------------------
// Scene catalogue: name, painter, and the 8 differences with click positions.
// Positions are in the scene's own 600x420 coordinates.
// ---------------------------------------------------------------------------

export const SCENES = [
  {
    id: 'pier',
    name: 'Dermaga Senja',
    sub: 'Sunset pier',
    draw: drawPier,
    diffs: [
      { x: 80, y: 192, label: 'the lantern flame' },
      { x: 480, y: 75, label: 'a gull in the sky' },
      { x: 281, y: 285, label: 'the top crate' },
      { x: 150, y: 384, label: 'the rope coil' },
      { x: 449, y: 201, label: 'the boat flag' },
      { x: 196, y: 352, label: 'the fish in the net' },
      { x: 438, y: 128, label: 'the cloud over the sun' },
      { x: 49, y: 400, label: 'the blue bucket' },
    ],
  },
  {
    id: 'night',
    name: 'Tengah Laut Malam',
    sub: 'Open sea at night',
    draw: drawNightSea,
    diffs: [
      { x: 480, y: 82, label: 'the moon' },
      { x: 430, y: 88, label: 'a star by the moon' },
      { x: 280, y: 282, label: 'the cabin lamp' },
      { x: 452, y: 250, label: 'the fishing rod' },
      { x: 127, y: 360, label: 'the whitecap wave' },
      { x: 528, y: 335, label: 'the buoy' },
      { x: 192, y: 322, label: 'the jumping fish' },
      { x: 150, y: 92, label: 'the cloud' },
    ],
  },
  {
    id: 'harbor',
    name: 'Pelabuhan Pagi',
    sub: 'Dawn harbor',
    draw: drawHarbor,
    diffs: [
      { x: 410, y: 111, label: 'the lighthouse beam' },
      { x: 182, y: 223, label: 'the flag' },
      { x: 129, y: 288, label: 'a lit window' },
      { x: 320, y: 64, label: 'a gull in the sky' },
      { x: 96, y: 392, label: 'the anchor' },
      { x: 270, y: 325, label: 'the boat stripe' },
      { x: 120, y: 158, label: 'the sun rays' },
      { x: 435, y: 393, label: 'the dock crate' },
    ],
  },
];
