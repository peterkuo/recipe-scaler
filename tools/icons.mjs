// Generates clean minimalist measuring-cup icons for Recipe Scaler (no external deps).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function sdBox(px, py, cx, cy, hw, hh, r = 0) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return out + inside - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const t = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy));
  return Math.hypot(wx - vx * t, wy - vy * t);
}

// Signed distance to a crisp geometric measuring cup with spout, handle, and graduation marks.
function iconCoverage(u, v) {
  // Normalized coordinates [-0.5, 0.5]
  const px = u - 0.5;
  const py = v - 0.5;

  // Cup body outline (tapered trapezoid drawn with stroke segments + rounded base)
  const topY = -0.22;
  const botY = 0.24;
  const topL = -0.21;
  const topR = 0.16;
  const botL = -0.15;
  const botR = 0.12;
  const stroke = 0.032;

  const dLeft = sdSegment(px, py, topL, topY, botL, botY);
  const dRight = sdSegment(px, py, topR, topY, botR, botY);
  const dBot = sdSegment(px, py, botL, botY, botR, botY);
  const dRim = sdSegment(px, py, topL - 0.04, topY - 0.015, topL, topY);
  const dTop = sdSegment(px, py, topL, topY, topR + 0.015, topY);

  // Handle on the right side
  const dHTop = sdSegment(px, py, topR - 0.005, -0.14, 0.255, -0.14);
  const dHMid = sdSegment(px, py, 0.255, -0.14, 0.23, 0.09);
  const dHBot = sdSegment(px, py, 0.23, 0.09, botR + 0.015, 0.09);

  // Liquid / ingredient fill inside lower portion of the cup (subtle warm tone layer handled separately)
  const dOutline = Math.min(dLeft, dRight, dBot, dRim, dTop, dHTop, dHMid, dHBot) - stroke * 0.5;

  // Three clean graduation ticks inside cup
  const tick1 = sdSegment(px, py, -0.11, -0.06, -0.01, -0.06) - 0.014;
  const tick2 = sdSegment(px, py, -0.095, 0.04, 0.03, 0.04) - 0.014;
  const tick3 = sdSegment(px, py, -0.08, 0.14, -0.005, 0.14) - 0.014;

  const dTicks = Math.min(tick1, tick2, tick3);

  // Soft scale accent dot inside upper space? Keep pure minimalist lines!
  return { dOutline, dTicks };
}

function insideFill(u, v) {
  const px = u - 0.5;
  const py = v - 0.5;
  const topFill = 0.04;
  const botFill = 0.23;
  if (py < topFill || py > botFill) return false;
  const t = (py - (-0.22)) / (0.24 - (-0.22));
  const left = -0.21 + (-0.15 - (-0.21)) * t;
  const right = 0.16 + (0.12 - 0.16) * t;
  return px > left + 0.012 && px < right - 0.012;
}

function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}

const bg = [0x47, 0x5d, 0x45];      // Deep herb green
const fg = [0xf6, 0xf2, 0xea];      // Warm linen cream
const fill = [0x6f, 0x87, 0x6c];    // Soft sage fill inside lower half

mkdirSync('icons', { recursive: true });
const force = process.argv.includes('--force');

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const aa = 1.5 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      // Subtle rounded frame feel on the icon itself? Full bleed square so OS masks cleanly.
      const { dOutline, dTicks } = iconCoverage(u, v);
      let col = bg;
      if (insideFill(u, v)) col = fill;
      const inkMask = Math.max(
        clamp(0.5 - dOutline / aa),
        clamp(0.5 - dTicks / aa)
      );
      // Slight rounded inner border accent not needed; keep ultra clean.
      const finalCol = mix(col, fg, inkMask);
      const idx = y * (n * 3 + 1) + 1 + x * 3;
      data[idx] = finalCol[0];
      data[idx + 1] = finalCol[1];
      data[idx + 2] = finalCol[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png, force ? undefined : { flag: 'wx' });
}
console.log('Generated icons/app-{180,192,512}.png');
