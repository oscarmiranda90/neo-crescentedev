/*
 * MIT License
 * Copyright (c) 2026 Oscar Crescente
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { CanvasKit, Shader, Surface } from 'canvaskit-wasm'

// Viscoelastic particle slime (Clavet, Beaudoin & Poulin 2005), seen from above on paper.
// Double density relaxation gives volume and surface tension, plastic springs give the
// stretch: masses that touch grow springs and fuse, strands that are pulled too far thin
// out, snap and leave two smaller pieces. Each particle carries its own dye, which only
// diffuses into its neighbours while the slime is being worked, so kneading marbles it.

const MAX_PARTICLES = 300;
const MAX_BUBBLES = 24;
const SPACING = 9;           // rest distance between particles, in points
const RENDER_RADIUS = 18;    // kernel radius the surface draws around each particle

const H = 21;                       // interaction radius
const SLOTS = 10;                   // spring slots per particle
const DT = 1 / 60;
const STIFF = 0.06, NEAR = 0.18;    // pressure and near pressure
const SPRING = 0.3, YIELD = 0.12, PLASTIC = 4;
const SIGMA = 7, BETA = 0.035;      // linear and quadratic viscosity
const FRICTION = 14;                // paper drag on free slime
const RELAX = 1.3;                  // how fast stretched slime forgets its shape
const MIX = 0.7;                    // dye diffusion while kneading
const GRAB = 27;                    // finger radius that holds material
const SCOOP = 40;                   // particles per spoonful

type Hold = { pointer: number; fx: number; fy: number; idx: number[]; w: number[]; ox: number[]; oy: number[] };
type Flight = {
  id: number; color: number; amount: number; mode: "scoop" | "air";
  x: number; y: number; fromX: number; fromY: number; toX: number; toY: number;
  time: number; duration: number; lift: number; angle: number;
};
type Bubble = { x: number; y: number; r: number; strain: number; stretch: number; angle: number; age: number };
type SlimeEvents = { splat: boolean; snap: boolean; grab: boolean; pop: boolean };

type SlimeWorld = {
  width: number; height: number; serial: number; awake: boolean; still: number; clock: number;
  n: number; x: number[]; y: number[]; px: number[]; py: number[]; vx: number[]; vy: number[];
  cl: number[]; ca: number[]; cb: number[]; cc: number[];
  springJ: number[]; springL: number[];
  pairI: number[]; pairJ: number[]; pairs: number;
  dens: number[]; nearD: number[];
  rho0: number; cols: number; rows: number; head: number[]; next: number[];
  holds: Hold[]; flights: Flight[]; bubbles: Bubble[];
  carry: number; broken: number; lastSnap: number;
  events: SlimeEvents;
};

/** Plain data handed to the surface every frame. */
type SlimeFrame = {
  count: number;
  sprites: number[];   // x, y, radius scale, r, g, b
  bubbles: number[];   // x, y, r, stretch, cos, sin
};

function srgbToOklab(r: number, g: number, b: number) {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

// Pigments in OKLab: lime, grape, rose, sky.
const PIGMENTS: number[][] = [srgbToOklab(0.49, 0.96, 0.065), srgbToOklab(0.66, 0.34, 0.99),
  srgbToOklab(1, 0.32, 0.63), srgbToOklab(0.21, 0.78, 0.97)];

function oklabToSrgb(L: number, a: number, b: number, out: number[], o: number) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const R = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const G = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const B = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const enc = (c: number) => {
    const v = Math.max(0, Math.min(1, c));
    return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  };
  out[o] = enc(R); out[o + 1] = enc(G); out[o + 2] = enc(B);
}

function zeros(n: number) {
  const a = new Array<number>(n);
  for (let i = 0; i < n; i++) a[i] = 0;
  return a;
}

function newWorld(): SlimeWorld {
  const springJ = zeros(MAX_PARTICLES * SLOTS);
  for (let i = 0; i < springJ.length; i++) springJ[i] = -1;
  // Density a particle sees inside a relaxed hexagonal sheet.
  let rho0 = 0;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const x = (i + (j % 2) * 0.5) * SPACING, y = j * SPACING * 0.866;
    const r = Math.hypot(x, y);
    if (r > 0 && r < H) rho0 += (1 - r / H) ** 2;
  }
  return {
    width: 0, height: 0, serial: 0, awake: false, still: 0, clock: 0,
    n: 0, x: zeros(MAX_PARTICLES), y: zeros(MAX_PARTICLES), px: zeros(MAX_PARTICLES), py: zeros(MAX_PARTICLES),
    vx: zeros(MAX_PARTICLES), vy: zeros(MAX_PARTICLES),
    cl: zeros(MAX_PARTICLES), ca: zeros(MAX_PARTICLES), cb: zeros(MAX_PARTICLES), cc: zeros(MAX_PARTICLES),
    springJ, springL: zeros(MAX_PARTICLES * SLOTS),
    pairI: zeros(MAX_PARTICLES * 24), pairJ: zeros(MAX_PARTICLES * 24), pairs: 0,
    dens: zeros(MAX_PARTICLES), nearD: zeros(MAX_PARTICLES),
    rho0, cols: 0, rows: 0, head: [], next: zeros(MAX_PARTICLES),
    holds: [], flights: [], bubbles: [], carry: 0, broken: 0, lastSnap: -1,
    events: { splat: false, snap: false, grab: false, pop: false },
  };
}

function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Offsets of a hexagonal disc of `count` particles, centre first. */
function disc(count: number) {
  const pts: number[][] = [];
  for (let ring = 0; pts.length < count && ring < 20; ring++) {
    for (let j = -ring; j <= ring; j++) for (let i = -ring; i <= ring; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * SPACING, y = j * SPACING * 0.866;
      const r = Math.hypot(x, y);
      if (r > (ring - 0.5) * SPACING && r <= (ring + 0.5) * SPACING) pts.push([x, y, r]);
    }
  }
  pts.sort((a, b) => a[2] - b[2]);
  return pts.slice(0, count);
}

function addParticle(world: SlimeWorld, x: number, y: number, vx: number, vy: number, color: number) {
  if (world.n >= MAX_PARTICLES) return -1;
  const i = world.n++;
  const pig = PIGMENTS[color] ?? PIGMENTS[0];
  world.x[i] = x; world.y[i] = y; world.px[i] = x; world.py[i] = y;
  world.vx[i] = vx; world.vy[i] = vy;
  world.cl[i] = pig[0]; world.ca[i] = pig[1]; world.cb[i] = pig[2]; world.cc[i] = Math.hypot(pig[1], pig[2]);
  for (let k = 0; k < SLOTS; k++) world.springJ[i * SLOTS + k] = -1;
  return i;
}

function addBlob(world: SlimeWorld, cx: number, cy: number, count: number, color: number, splat: number, dirX: number, dirY: number) {
  const pts = disc(count);
  for (let k = 0; k < pts.length; k++) {
    const [ox, oy, r] = pts[k];
    const out = r > 0 ? splat * (0.4 + r / (SPACING * 5)) / r : 0;
    addParticle(world, cx + ox, cy + oy, ox * out + dirX, oy * out + dirY, color);
  }
}

function addBubble(world: SlimeWorld, x: number, y: number, r: number) {
  if (world.bubbles.length >= MAX_BUBBLES) return;
  world.bubbles.push({ x, y, r, strain: 0, stretch: 1, angle: 0, age: 0 });
}

function sizeWorld(world: SlimeWorld, width: number, height: number) {
  if (width < 1 || height < 1) return;
  if (world.width > 0) {
    const sx = width / world.width, sy = height / world.height;
    for (let i = 0; i < world.n; i++) {
      world.x[i] *= sx; world.px[i] *= sx; world.y[i] *= sy; world.py[i] *= sy;
    }
    for (const b of world.bubbles) { b.x *= sx; b.y *= sy; }
    for (const f of world.flights) { f.x *= sx; f.toX *= sx; f.fromX *= sx; f.y *= sy; f.toY *= sy; f.fromY *= sy; }
  } else {
    const cx = width * 0.46, cy = height * 0.44;
    addBlob(world, cx, cy, 95, 0, 0, 0, 0);
    addBlob(world, cx + 74, cy + 52, 55, 1, 0, 0, 0);
    for (let k = 0; k < 7; k++) {
      const a = hash(k + 3) * 6.283, d = hash(k + 9) * 42;
      addBubble(world, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.8 + 4.2 * hash(k + 17) ** 2);
    }
    addBubble(world, cx + 74, cy + 50, 4.5);
    addBubble(world, cx + 66, cy + 60, 2.2);
  }
  world.width = width; world.height = height;
  world.cols = Math.ceil(width / H) + 1;
  world.rows = Math.ceil(height / H) + 1;
  world.head = new Array<number>(world.cols * world.rows);
  world.awake = true; world.still = 0;
}

// ---------------------------------------------------------------- simulation

function buildPairs(world: SlimeWorld) {
  const { cols, rows, head, next, x, y, n } = world;
  for (let c = 0; c < head.length; c++) head[c] = -1;
  for (let i = 0; i < n; i++) {
    const cx = Math.min(cols - 1, Math.max(0, Math.floor(x[i] / H)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor(y[i] / H)));
    const c = cy * cols + cx;
    next[i] = head[c]; head[c] = i;
  }
  const reach = (H * 1.15) ** 2;
  const pairCap = world.pairI.length;
  let count = 0;
  for (let i = 0; i < n && count < pairCap; i++) {
    const cx = Math.min(cols - 1, Math.max(0, Math.floor(x[i] / H)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor(y[i] / H)));
    for (let gy = Math.max(0, cy - 1); gy <= Math.min(rows - 1, cy + 1); gy++) {
      for (let gx = Math.max(0, cx - 1); gx <= Math.min(cols - 1, cx + 1); gx++) {
        for (let j = head[gy * cols + gx]; j >= 0; j = next[j]) {
          if (j <= i) continue;
          const dx = x[j] - x[i], dy = y[j] - y[i];
          if (dx * dx + dy * dy < reach && count < pairCap) {
            world.pairI[count] = i; world.pairJ[count] = j; count++;
          }
        }
      }
    }
  }
  world.pairs = count;
}

function findSpring(world: SlimeWorld, i: number, j: number) {
  const base = i * SLOTS;
  for (let k = 0; k < SLOTS; k++) if (world.springJ[base + k] === j) return base + k;
  return -1;
}

function substep(world: SlimeWorld) {
  const { x, y, px, py, vx, vy, n, pairI, pairJ, springJ, springL } = world;
  buildPairs(world);
  const pairs = world.pairs;

  // Viscosity and dye exchange along each neighbour pair.
  for (let p = 0; p < pairs; p++) {
    const i = pairI[p], j = pairJ[p];
    const dx = x[j] - x[i], dy = y[j] - y[i];
    const r = Math.hypot(dx, dy);
    if (r >= H || r < 1e-4) continue;
    const q = 1 - r / H, nx = dx / r, ny = dy / r;
    const u = (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny;
    if (u > 0) {
      const impulse = Math.min(u, DT * q * (SIGMA * u + BETA * u * u)) * 0.5;
      vx[i] -= impulse * nx; vy[i] -= impulse * ny;
      vx[j] += impulse * nx; vy[j] += impulse * ny;
    }
    const shear = Math.hypot(vx[i] - vx[j], vy[i] - vy[j]);
    const mix = DT * q * MIX * Math.min(1, Math.max(0, shear - 25) / 160) * 0.5;
    if (mix > 0) {
      const dl = (world.cl[j] - world.cl[i]) * mix, da = (world.ca[j] - world.ca[i]) * mix;
      const db = (world.cb[j] - world.cb[i]) * mix, dc = (world.cc[j] - world.cc[i]) * mix;
      world.cl[i] += dl; world.cl[j] -= dl; world.ca[i] += da; world.ca[j] -= da;
      world.cb[i] += db; world.cb[j] -= db; world.cc[i] += dc; world.cc[j] -= dc;
    }
  }

  // Paper drag, then predict.
  const drag = Math.exp(-FRICTION * DT);
  for (let i = 0; i < n; i++) {
    vx[i] *= drag; vy[i] *= drag;
    px[i] = x[i]; py[i] = y[i];
    x[i] += vx[i] * DT; y[i] += vy[i] * DT;
  }

  // Fingers pull the material they hold toward where it should be.
  for (const hold of world.holds) {
    for (let k = 0; k < hold.idx.length; k++) {
      const i = hold.idx[k];
      if (i < 0 || i >= n) continue;
      const pull = hold.w[k];
      x[i] += (hold.fx + hold.ox[k] - x[i]) * pull;
      y[i] += (hold.fy + hold.oy[k] - y[i]) * pull;
      hold.ox[k] *= 0.9995; hold.oy[k] *= 0.9995;
    }
  }

  // Grow springs between touching neighbours; this is what fuses two puddles.
  for (let p = 0; p < pairs; p++) {
    const i = pairI[p], j = pairJ[p];
    const r = Math.hypot(x[j] - x[i], y[j] - y[i]);
    if (r >= H * 0.92 || findSpring(world, i, j) >= 0) continue;
    const base = i * SLOTS;
    for (let k = 0; k < SLOTS; k++) {
      if (springJ[base + k] < 0) { springJ[base + k] = j; springL[base + k] = r; break; }
    }
  }

  // Plastic springs: stretch them and they lengthen; stretch them too far and they snap.
  for (let i = 0; i < n; i++) {
    const base = i * SLOTS;
    for (let k = 0; k < SLOTS; k++) {
      const j = springJ[base + k];
      if (j < 0) continue;
      if (j >= n) { springJ[base + k] = -1; continue; }
      const dx = x[j] - x[i], dy = y[j] - y[i];
      const r = Math.hypot(dx, dy);
      let L = springL[base + k];
      const tolerance = YIELD * L;
      if (r > L + tolerance) L += DT * PLASTIC * (r - L - tolerance);
      else if (r < L - tolerance) L -= DT * PLASTIC * (L - tolerance - r);
      // Rest lengths creep back, so a stretched neck slowly pulls itself round again.
      L += (SPACING - L) * DT * RELAX;
      if (L > H || r > H * 1.7) { springJ[base + k] = -1; world.broken++; continue; }
      springL[base + k] = L;
      if (r < 1e-4) continue;
      const d = SPRING * (1 - L / H) * (L - r) * 0.5;
      const ux = dx / r * d, uy = dy / r * d;
      x[i] -= ux; y[i] -= uy; x[j] += ux; y[j] += uy;
    }
  }

  // Double density relaxation: keeps volume, pulls loose particles back (surface tension).
  const dens = world.dens, nearD = world.nearD;
  for (let i = 0; i < n; i++) { dens[i] = 0; nearD[i] = 0; }
  for (let p = 0; p < pairs; p++) {
    const i = pairI[p], j = pairJ[p];
    const r = Math.hypot(x[j] - x[i], y[j] - y[i]);
    if (r >= H) continue;
    const q = 1 - r / H, q2 = q * q;
    dens[i] += q2; dens[j] += q2; nearD[i] += q2 * q; nearD[j] += q2 * q;
  }
  for (let p = 0; p < pairs; p++) {
    const i = pairI[p], j = pairJ[p];
    const dx = x[j] - x[i], dy = y[j] - y[i];
    const r = Math.hypot(dx, dy);
    if (r >= H || r < 1e-4) continue;
    const q = 1 - r / H;
    const P = STIFF * ((dens[i] + dens[j]) * 0.5 - world.rho0);
    const PN = NEAR * (nearD[i] + nearD[j]) * 0.5;
    const D = H * (P * q + PN * q * q) * 0.5;
    const ux = dx / r * D, uy = dy / r * D;
    x[i] -= ux; y[i] -= uy; x[j] += ux; y[j] += uy;
  }

  // Keep the slime on the sheet and derive velocities from what actually moved.
  const m = 6, w = world.width, h = world.height;
  for (let i = 0; i < n; i++) {
    if (x[i] < m) x[i] = m; else if (x[i] > w - m) x[i] = w - m;
    if (y[i] < m) y[i] = m; else if (y[i] > h - m) y[i] = h - m;
    vx[i] = (x[i] - px[i]) / DT; vy[i] = (y[i] - py[i]) / DT;
  }
}

/** Velocity, material amount and stretch rate around a point inside the slime. */
function sample(world: SlimeWorld, bx: number, by: number, out: number[]) {
  const { cols, rows, head, next, x, y, vx, vy } = world;
  const cx = Math.floor(bx / H), cy = Math.floor(by / H);
  let wsum = 0, ux = 0, uy = 0, esum = 0, exx = 0, exy = 0, eyy = 0;
  // Two passes over the 3x3 neighbourhood: mean velocity, then its stretch around the point.
  for (let pass = 0; pass < 2; pass++) {
    if (pass === 1 && wsum > 0) { ux /= wsum; uy /= wsum; }
    for (let gy = Math.max(0, cy - 1); gy <= Math.min(rows - 1, cy + 1); gy++) {
      for (let gx = Math.max(0, cx - 1); gx <= Math.min(cols - 1, cx + 1); gx++) {
        for (let i = head[gy * cols + gx]; i >= 0; i = next[i]) {
          const dx = x[i] - bx, dy = y[i] - by;
          const r2 = dx * dx + dy * dy;
          if (r2 >= H * H) continue;
          const q = 1 - Math.sqrt(r2) / H, w = q * q;
          if (pass === 0) { wsum += w; ux += vx[i] * w; uy += vy[i] * w; continue; }
          if (r2 < 1) continue;
          const dvx = vx[i] - ux, dvy = vy[i] - uy;
          exx += w * dvx * dx / r2; eyy += w * dvy * dy / r2; exy += w * 0.5 * (dvx * dy + dvy * dx) / r2;
          esum += w;
        }
      }
    }
  }
  if (esum > 0) { exx /= esum; eyy /= esum; exy /= esum; }
  // Largest principal stretch rate and its direction.
  const tr = (exx + eyy) * 0.5, det = Math.sqrt(((exx - eyy) * 0.5) ** 2 + exy * exy);
  out[0] = ux; out[1] = uy; out[2] = wsum; out[3] = tr + det;
  out[4] = 0.5 * Math.atan2(2 * exy, exx - eyy);
}

function stepBubbles(world: SlimeWorld, dt: number) {
  const bubbles = world.bubbles;
  const s = [0, 0, 0, 0, 0];
  for (let k = bubbles.length - 1; k >= 0; k--) {
    const b = bubbles[k];
    sample(world, b.x, b.y, s);
    b.age += dt;
    // A bubble that reaches the surface pops.
    if (s[2] < world.rho0 * 0.42 || b.r < 1.2) {
      bubbles.splice(k, 1);
      if (b.r >= 1.2) world.events.pop = true;
      continue;
    }
    b.x += s[0] * dt; b.y += s[1] * dt;
    const rate = Math.max(0, s[3]);
    b.stretch += (Math.min(1.9, 1 + rate * 0.05) - b.stretch) * Math.min(1, dt * 10);
    if (rate > 0.5) b.angle = s[4];
    b.strain = Math.max(0, b.strain + (rate - 1.5) * dt);
    // Pulled hard enough, one pocket pinches into two smaller ones.
    if (b.strain > 0.35 && b.r > 2.6 && bubbles.length < MAX_BUBBLES) {
      const r = b.r / Math.SQRT2, cx = Math.cos(b.angle) * r * 1.15, cy = Math.sin(b.angle) * r * 1.15;
      b.r = r; b.strain = 0; b.stretch = 1;
      bubbles.push({ x: b.x + cx, y: b.y + cy, r, strain: 0, stretch: 1, angle: b.angle, age: 0 });
      b.x -= cx; b.y -= cy;
    }
  }
  // Pockets that touch coalesce, keeping their combined area.
  for (let a = 0; a < bubbles.length; a++) {
    for (let c = bubbles.length - 1; c > a; c--) {
      const p = bubbles[a], q = bubbles[c];
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d > (p.r + q.r) * 0.92) continue;
      const ap = p.r * p.r, aq = q.r * q.r;
      p.x = (p.x * ap + q.x * aq) / (ap + aq); p.y = (p.y * ap + q.y * aq) / (ap + aq);
      p.r = Math.sqrt(ap + aq); p.stretch = 1.35; p.angle = Math.atan2(q.y - p.y, q.x - p.x);
      bubbles.splice(c, 1);
    }
  }
}

function removeParticle(world: SlimeWorld, i: number) {
  const last = --world.n;
  if (i !== last) {
    world.x[i] = world.x[last]; world.y[i] = world.y[last];
    world.px[i] = world.px[last]; world.py[i] = world.py[last];
    world.vx[i] = world.vx[last]; world.vy[i] = world.vy[last];
    world.cl[i] = world.cl[last]; world.ca[i] = world.ca[last];
    world.cb[i] = world.cb[last]; world.cc[i] = world.cc[last];
  }
  for (const hold of world.holds) {
    for (let k = 0; k < hold.idx.length; k++) {
      if (hold.idx[k] === i) hold.idx[k] = -1;
      else if (hold.idx[k] === last) hold.idx[k] = i;
    }
  }
}

// Make room by thinning old slime everywhere a little, never under a finger.
function makeRoom(world: SlimeWorld, need: number) {
  const held = new Set<number>();
  for (const hold of world.holds) for (const i of hold.idx) held.add(i);
  let tries = 0;
  while (world.n + need > MAX_PARTICLES && tries++ < 4000) {
    const i = Math.floor(hash(world.serial * 31 + tries) * world.n);
    if (held.has(i) || held.has(world.n - 1)) continue;
    removeParticle(world, i);
  }
  // Indices moved, so let the springs regrow from the current shape.
  for (let k = 0; k < world.springJ.length; k++) world.springJ[k] = -1;
}

function land(world: SlimeWorld, f: Flight) {
  makeRoom(world, f.amount);
  let covered = 0;
  for (let i = 0; i < world.n; i++) {
    if (Math.hypot(world.x[i] - f.toX, world.y[i] - f.toY) < 34) covered++;
  }
  const speed = 70;
  addBlob(world, f.toX, f.toY, f.amount, f.color, 95, Math.cos(f.angle) * speed, Math.sin(f.angle) * speed);
  // Air folds in with every splat, and more of it where it lands on other slime.
  const pockets = 2 + (covered > 6 ? 2 : 0);
  for (let k = 0; k < pockets; k++) {
    const a = hash(f.id * 7 + k) * 6.283, d = 6 + hash(f.id * 13 + k) * 16;
    addBubble(world, f.toX + Math.cos(a) * d, f.toY + Math.sin(a) * d, 1.8 + 3.6 * hash(f.id * 3 + k));
  }
  world.events.splat = true;
}

function stepFlights(world: SlimeWorld, dt: number) {
  for (let k = world.flights.length - 1; k >= 0; k--) {
    const f = world.flights[k];
    if (f.mode !== "air") continue;
    f.time += dt;
    const t = Math.min(1, f.time / f.duration);
    f.x = f.fromX + (f.toX - f.fromX) * t;
    f.y = f.fromY + (f.toY - f.fromY) * t - 4 * f.lift * t * (1 - t);
    if (t >= 1) { world.flights.splice(k, 1); land(world, f); }
  }
}

function stepWorld(world: SlimeWorld, elapsed: number) {
  if (world.width <= 0) return;
  const frame = Math.min(Math.max(elapsed, 0), 1 / 20);
  world.carry = Math.min(world.carry + frame, DT * 4);
  world.broken = 0;
  let steps = 0;
  while (world.carry >= DT && steps < 3) {
    substep(world);
    world.carry -= DT; steps++;
  }
  world.clock += frame;
  stepBubbles(world, frame);
  stepFlights(world, frame);
  if (world.holds.length && world.broken >= 3 && world.clock - world.lastSnap > 0.3) {
    world.events.snap = true; world.lastSnap = world.clock;
  }
  // Springs and pressure keep trading tiny nudges forever; below a crawl nobody can see it,
  // so the sheet goes to sleep and stops spending frames.
  let fastest = 0, total = 0;
  for (let i = 0; i < world.n; i++) {
    const speed = Math.abs(world.vx[i]) + Math.abs(world.vy[i]);
    fastest = Math.max(fastest, speed); total += speed;
  }
  const calm = fastest < 12 && total < world.n * 0.9;
  world.still = calm ? world.still + frame : 0;
  world.awake = world.holds.length > 0 || world.flights.length > 0 || world.still < 0.4;
}

// ---------------------------------------------------------------- touches

function grab(world: SlimeWorld, pointer: number, fx: number, fy: number) {
  let closest = Infinity;
  for (let i = 0; i < world.n; i++) closest = Math.min(closest, Math.hypot(world.x[i] - fx, world.y[i] - fy));
  if (closest > RENDER_RADIUS * 0.9) return false;
  const hold: Hold = { pointer, fx, fy, idx: [], w: [], ox: [], oy: [] };
  // Material under another finger stays with that finger, so two hands can pull it apart.
  const taken = new Set<number>();
  for (const other of world.holds) if (other.pointer !== pointer) for (const i of other.idx) taken.add(i);
  for (let i = 0; i < world.n; i++) {
    if (taken.has(i)) continue;
    const dx = world.x[i] - fx, dy = world.y[i] - fy;
    const d = Math.hypot(dx, dy);
    if (d > GRAB) continue;
    hold.idx.push(i); hold.w.push(0.75 * (1 - d / GRAB) ** 1.5 + 0.05);
    hold.ox.push(dx * 0.85); hold.oy.push(dy * 0.85);
  }
  if (!hold.idx.length) return false;
  world.holds = world.holds.filter(h => h.pointer !== pointer);
  world.holds.push(hold);
  world.events.grab = true;
  world.awake = true; world.still = 0;
  return true;
}

function drag(world: SlimeWorld, pointer: number, fx: number, fy: number) {
  for (const hold of world.holds) {
    if (hold.pointer !== pointer) continue;
    hold.fx = Math.max(4, Math.min(world.width - 4, fx));
    hold.fy = Math.max(4, Math.min(world.height - 4, fy));
  }
  world.awake = true;
}

function letGo(world: SlimeWorld, pointer: number) {
  world.holds = world.holds.filter(h => h.pointer !== pointer);
}

// ---------------------------------------------------------------- pots

function scoop(world: SlimeWorld, color: number, size: number) {
  if (world.width <= 0) return 0;
  const id = ++world.serial;
  const x = world.width * (color + 0.5) / 4, y = world.height + 12;
  world.flights.push({ id, color, amount: Math.round(SCOOP * Math.max(.65, Math.min(1.65, size))), mode: "scoop", x, y, fromX: x, fromY: y, toX: x, toY: y,
    time: 0, duration: 0, lift: 0, angle: -Math.PI / 2 });
  world.awake = true;
  return id;
}

function toss(world: SlimeWorld, id: number, vx: number, vy: number, tap: boolean, reduced: boolean) {
  const f = world.flights.find(item => item.id === id);
  if (!f || f.mode !== "scoop") return false;
  const w = world.width, h = world.height, m = 40;
  const tapX = w * (0.24 + ((id * 0.618) % 1) * 0.52);
  const tapY = h * (0.29 + ((id * 0.382) % 1) * 0.42);
  f.fromX = f.x; f.fromY = f.y;
  f.toX = Math.max(m, Math.min(w - m, tap ? tapX : f.x + vx * 0.16));
  f.toY = Math.max(m, Math.min(h - m, tap ? tapY : f.y + Math.min(-h * 0.13, vy * 0.21)));
  const travel = Math.hypot(f.toX - f.x, f.toY - f.y);
  f.duration = Math.max(0.36, Math.min(0.62, 0.34 + travel * 0.00043));
  f.lift = Math.min(h * 0.22, travel * 0.42, f.toY * 0.72);
  f.angle = Math.atan2(f.toY - f.y, f.toX - f.x);
  f.mode = "air"; f.time = 0;
  if (reduced) f.duration = 0.001;
  world.awake = true; world.still = 0;
  return true;
}

// ---------------------------------------------------------------- output

const MAX_FLIGHT_PARTICLES = Math.round(SCOOP * 1.65);
const SCOOP_SHAPE = disc(MAX_FLIGHT_PARTICLES);

function slimeFrame(world: SlimeWorld): SlimeFrame {
  const sprites: number[] = [];
  const rgb = [0, 0, 0];
  for (let i = 0; i < world.n; i++) {
    // Chroma is diffused on its own so that mixed dye stays vivid instead of greying out.
    let a = world.ca[i], b = world.cb[i];
    const c = Math.hypot(a, b);
    let L = world.cl[i];
    if (c > 1e-4) {
      // Where two dyes met, restore their chroma and lift the lightness so it reads candy, not mud.
      const loss = Math.max(0, 1 - c / Math.max(world.cc[i], 1e-4));
      const k = world.cc[i] / c; a *= k; b *= k; L += 0.12 * Math.min(1, loss * 2.5);
    }
    oklabToSrgb(L, a, b, rgb, 0);
    sprites.push(world.x[i], world.y[i], 1, rgb[0], rgb[1], rgb[2]);
  }
  for (const f of world.flights) {
    const pig = PIGMENTS[f.color] ?? PIGMENTS[0];
    oklabToSrgb(pig[0], pig[1], pig[2], rgb, 0);
    const t = f.mode === "air" ? Math.min(1, f.time / f.duration) : 0;
    const scale = f.mode === "scoop" ? 0.72 : 0.72 + 0.28 * t + 0.25 * Math.sin(Math.PI * t);
    for (let i = 0; i < f.amount && sprites.length / 6 < MAX_PARTICLES + MAX_FLIGHT_PARTICLES; i++) {
      const [ox, oy] = SCOOP_SHAPE[i];
      sprites.push(f.x + ox * scale, f.y + oy * scale, scale, rgb[0], rgb[1], rgb[2]);
    }
  }
  const bubbles: number[] = [];
  for (const b of world.bubbles) {
    const grow = Math.min(1, b.age * 6);
    bubbles.push(b.x, b.y, b.r * grow, b.stretch, Math.cos(b.angle), Math.sin(b.angle));
  }
  return { count: sprites.length / 6, sprites, bubbles };
}

const BUBBLE_CAPACITY = MAX_BUBBLES;

// Second pass over the splatted particles. `density` holds premultiplied dye in RGB and the
// summed kernel in alpha, in device pixels; `paper` is the same sheet the board shows.
const gelSkSL = `
uniform shader density;
uniform shader paper;
uniform float pd;
uniform float bubbleCount;
uniform float4 bubble[${BUBBLE_CAPACITY}];     // centre, radius, stretch (device px)
uniform float4 bubbleAxis[${BUBBLE_CAPACITY}]; // cos, sin

const float ISO = 0.30;

float heightAt(float a) {
  // Steep meniscus at the lip, a soft dome inside.
  return sqrt(clamp((a - ISO) / 0.55, 0.0, 1.0));
}

half4 main(float2 p) {
  float3 sheet = paper.eval(p).rgb;
  half4 here = density.eval(p);
  float a = here.a;

  // Coloured contact shadow: light from the top-left passes through the gel.
  float2 so = float2(2.2, 3.6) * pd;
  half4 s1 = density.eval(p - so);
  half4 s2 = density.eval(p - so * 2.4);
  float shadow = .20 * smoothstep(.10, .55, s1.a) + .09 * smoothstep(.02, .45, s2.a);
  float3 shadowDye = s1.a > .01 ? clamp(s1.rgb / s1.a, 0.0, 1.0) : float3(1);
  float3 ground = sheet * (1.0 - shadow * (float3(1.1) - .55 * shadowDye));
  if (a < ISO - .12) return half4(ground, 1);

  float e = 1.6 * pd;
  float ax0 = density.eval(p - float2(e, 0)).a, ax1 = density.eval(p + float2(e, 0)).a;
  float ay0 = density.eval(p - float2(0, e)).a, ay1 = density.eval(p + float2(0, e)).a;
  float2 g = float2(ax1 - ax0, ay1 - ay0) / (2.0 * e);   // points inward
  float gl = max(length(g), 1e-5);
  float dist = (a - ISO) / gl;                           // device px, positive inside
  float coverage = smoothstep(-.75, .75, dist);
  float dl = dist / pd;                                  // points inside the lip

  float h = heightAt(a);
  // Normals from a wider stencil, so particle ripples do not wobble the refraction.
  float en = 4.5 * pd;
  float2 dh = float2(
    heightAt(density.eval(p + float2(en, 0)).a) - heightAt(density.eval(p - float2(en, 0)).a),
    heightAt(density.eval(p + float2(0, en)).a) - heightAt(density.eval(p - float2(0, en)).a)) / (2.0 * en);
  // Near the lip the narrow stencil is the truer one.
  float2 dhLip = float2(heightAt(ax1) - heightAt(ax0), heightAt(ay1) - heightAt(ay0)) / (2.0 * e);
  dh = mix(dhLip, dh, smoothstep(2.0, 7.0, dist / pd));
  float2 nxy = -dh * 15.0 * pd;
  float3 n = normalize(float3(nxy, 1.0));
  float2 outward = -g / gl;

  float3 dye = clamp(here.rgb / max(a, .001), 0.0, 1.0);

  // The dome bends the sheet towards its centre; a hint of dispersion on lines.
  float2 lens = n.xy * h * 16.0 * pd;
  float3 through = paper.eval(p - lens).rgb;
  through.r = paper.eval(p - lens * 1.08).r;
  through.b = paper.eval(p - lens * .92).b;

  // Beer-Lambert: thin lips stay clear and bright, the deep middle saturates.
  float depth = .30 + 1.15 * h;
  float3 transmission = pow(max(dye, float3(.02)), float3(depth));

  // Air pockets: real, moving bubbles from the simulation.
  float bIn = 0.0, bRing = 0.0, bDot = 0.0, bCrescent = 0.0;
  for (int i = 0; i < ${BUBBLE_CAPACITY}; i++) {
    if (float(i) >= bubbleCount) break;
    float4 B = bubble[i];
    float2 d = p - B.xy;
    if (abs(d.x) > B.z * 2.2 || abs(d.y) > B.z * 2.2) continue;
    float2 ax = bubbleAxis[i].xy;
    float2 l = float2(dot(d, ax), dot(d, float2(-ax.y, ax.x)));
    l = float2(l.x / B.w, l.y * B.w) / max(B.z, .5);
    float r = length(l);
    float aa = 1.2 / max(B.z, 1.0);
    float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
    bIn = max(bIn, inside);
    bRing = max(bRing, inside * smoothstep(.45, .98, r));
    bDot = max(bDot, 1.0 - smoothstep(.12, .34, length(l - float2(-.36, -.40))));
    float2 u = l / max(r, .001);
    bCrescent = max(bCrescent, inside * smoothstep(.55, .95, r) * max(0.0, dot(u, float2(.6, .8))));
  }
  float bubbleDepth = smoothstep(.08, .45, h);
  bIn *= bubbleDepth; bRing *= bubbleDepth; bDot *= bubbleDepth * bIn; bCrescent *= bubbleDepth;

  float diffuse = dot(n, normalize(float3(-.39, -.58, .73)));
  float3 gel = through * mix(transmission, pow(max(dye, float3(.02)), float3(.25)), bIn * .7);
  gel *= .80 + .22 * diffuse;
  // Light scattered inside the body lifts the dye a little, more where it is thick.
  gel += dye * .06 * h;
  gel *= 1.0 - .30 * bRing;
  gel = mix(gel, float3(1, .995, .9), .45 * bCrescent);

  // The bright internal-reflection crescent on the shaded side and the dyed outer lip.
  float facing = dot(outward, float2(-.57, -.82));
  float rim = exp(-abs(dl - 1.4) / 1.3);
  gel = mix(gel, float3(1, .99, .86), rim * (.10 + .48 * smoothstep(-.25, .9, -facing)));
  gel *= 1.0 - .20 * exp(-max(dl, 0.0) / 1.6);
  float innerRim = exp(-abs(dl - 3.2) / 1.6);
  gel = mix(gel, mix(float3(1, .996, .87), dye, .2), .40 * innerRim * smoothstep(.5, .98, -facing));

  // Window reflection, its companion and a soft bloom, then a Fresnel sheen at grazing angles.
  float2 lightDir = float2(-.57, -.82);
  float2 hv = float2(dot(n.xy, lightDir) - .50, dot(n.xy, float2(.82, -.57)));
  float spec = hv.x * hv.x / .0024 + hv.y * hv.y / .09;
  float2 h2 = hv - float2(.11, .36);
  float spec2 = h2.x * h2.x / .0013 + h2.y * h2.y / .007;
  float shine = .78 * exp(-spec * spec) + .18 * exp(-spec * .15) + .70 * exp(-spec2);
  float fresnel = pow(1.0 - n.z, 2.0) * (.18 + .32 * max(facing, 0.0));
  gel = mix(gel, float3(1, .999, .966), clamp(shine + fresnel + .9 * bDot, 0.0, .97));

  return half4(mix(ground, gel, coverage), 1);
}
`;

export type SlimeOptions = {
  color: 0 | 1 | 2 | 3
  size: number
  paper: 'cream' | 'mint' | 'lilac'
  motion: boolean
}

export const slimeDefaults: SlimeOptions = { color: 0, size: 1, paper: 'cream', motion: true }

export type SlimeCanvasHandle = {
  launch: () => void
  stretch: () => void
  reset: () => void
}

type Props = Partial<SlimeOptions> & {
  wasmUrl: string
  className?: string
  label?: string
  onStatus?: (status: 'loading' | 'ready' | 'error') => void
}

const paperTints = {
  cream: [0.99, 0.969, 0.917],
  mint: [0.902, 0.958, 0.927],
  lilac: [0.955, 0.925, 0.978],
}
const paperSkSL = `
uniform float3 tint;
half4 main(float2 p) {
  float2 q = fract(p * float2(.1031,.0973));
  float fiber = fract(52.9829189 * fract(dot(p, float2(.06711056,.00583715))));
  float tooth = fract(sin(dot(floor(p * 1.7),float2(16.318,78.233))) * 43189.17);
  return half4(tint - .021 * fiber - .024 * tooth * tooth + .006 * q.x,1);
}`

let runtime: { url: string; promise: Promise<CanvasKit> } | undefined
function loadCanvasKit(url: string) {
  if (runtime?.url === url) return runtime.promise
  const promise = import('canvaskit-wasm').then(({ default: init }) => init({ locateFile: () => url }))
  runtime = { url, promise }
  void promise.catch(() => { if (runtime?.promise === promise) runtime = undefined })
  return promise
}

function createKernel(ck: CanvasKit) {
  const side = 128
  const pixels = new Uint8Array(side * side * 4)
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const distance = ((x + .5 - side / 2) ** 2 + (y + .5 - side / 2) ** 2) / (side / 2) ** 2
    const value = Math.round(255 * Math.max(0, 1 - distance) ** 3)
    const offset = (y * side + x) * 4
    pixels.fill(value, offset, offset + 4)
  }
  return ck.MakeImage({
    width: side, height: side, colorType: ck.ColorType.RGBA_8888,
    alphaType: ck.AlphaType.Premul, colorSpace: ck.ColorSpace.SRGB,
  }, pixels, side * 4)
}

function createSlime(ck: CanvasKit, element: HTMLCanvasElement, initial: SlimeOptions, onFailure: () => void) {
  const effect = ck.RuntimeEffect.Make(gelSkSL)
  const paperEffect = ck.RuntimeEffect.Make(paperSkSL)
  const kernel = createKernel(ck)
  const contextId = ck.GetWebGLContext(element, { alpha: 0 })
  const context = contextId > 0 ? ck.MakeWebGLContext(contextId) : null
  if (!effect || !paperEffect || !kernel || !context) {
    effect?.delete()
    paperEffect?.delete()
    kernel?.delete()
    context?.delete()
    if (contextId > 0) ck.deleteContext(contextId)
    throw new Error('Unable to initialize the slime renderer')
  }
  const paint = new ck.Paint()
  const stamp = new ck.Paint()
  stamp.setBlendMode(ck.BlendMode.Plus)
  const side = kernel.width()
  const capacity = MAX_PARTICLES + MAX_FLIGHT_PARTICLES
  const rects = new Float32Array(capacity * 4)
  for (let i = 0; i < capacity; i++) rects.set([0, 0, side, side], i * 4)
  const transforms = new Float32Array(capacity * 4)
  const colors = new Uint32Array(capacity)
  const uniforms = new Float32Array(effect.getUniformFloatCount())
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  let options = initial
  let paper: Shader = paperEffect.makeShader(paperTints[options.paper])
  let world = newWorld()
  let surface: Surface | null = null
  let density: Surface | null = null
  let scale = 1
  let frame = 0
  let previous = 0
  let failed = false
  let stretchFrames = 0
  const pointers = new Set<number>()

  function draw() {
    if (!surface || !density) return
    const state = slimeFrame(world)
    const target = density.getCanvas()
    target.clear(ck.TRANSPARENT)
    for (let i = 0; i < state.count; i++) {
      const s = i * 6
      const ratio = (2 * RENDER_RADIUS * scale / side) * state.sprites[s + 2]
      transforms.set([ratio, 0, state.sprites[s] * scale - ratio * side / 2,
        state.sprites[s + 1] * scale - ratio * side / 2], i * 4)
      colors[i] = ck.ColorAsInt(255 * state.sprites[s + 3], 255 * state.sprites[s + 4], 255 * state.sprites[s + 5], 56)
    }
    if (state.count) target.drawAtlas(kernel!, rects.subarray(0, state.count * 4),
      transforms.subarray(0, state.count * 4), stamp, ck.BlendMode.Modulate, colors.subarray(0, state.count))
    const image = density.makeImageSnapshot()
    const field = image.makeShaderOptions(ck.TileMode.Decal, ck.TileMode.Decal, ck.FilterMode.Linear, ck.MipmapMode.None)
    uniforms.fill(0)
    uniforms[0] = scale
    uniforms[1] = Math.min(BUBBLE_CAPACITY, state.bubbles.length / 6)
    for (let i = 0; i < uniforms[1]; i++) {
      const b = i * 6
      uniforms.set([state.bubbles[b] * scale, state.bubbles[b + 1] * scale,
        state.bubbles[b + 2] * scale, state.bubbles[b + 3]], 2 + i * 4)
      uniforms.set([state.bubbles[b + 4], state.bubbles[b + 5]], 2 + (BUBBLE_CAPACITY + i) * 4)
    }
    const shader = effect!.makeShaderWithChildren(uniforms, [field, paper])
    try {
      paint.setShader(shader)
      surface.getCanvas().drawPaint(paint)
      surface.flush()
    } finally {
      paint.setShader(null)
      shader.delete()
      field.delete()
      image.delete()
    }
  }
  function fail() {
    failed = true
    cancelAnimationFrame(frame)
    frame = 0
    onFailure()
  }
  const request = () => { if (!frame && !failed) frame = requestAnimationFrame(tick) }
  function tick(now: number) {
    frame = 0
    try {
      if (world.awake) stepWorld(world, previous ? (now - previous) / 1000 : 1 / 60)
      if (stretchFrames > 0 && --stretchFrames === 0) letGo(world, -1)
      draw()
      previous = world.awake ? now : 0
      if (world.awake) request()
    } catch {
      fail()
    }
  }
  function resize() {
    const rect = element.getBoundingClientRect()
    if (failed || rect.width < 1 || rect.height < 1) return
    scale = Math.min(window.devicePixelRatio || 1, 1.5)
    const width = Math.round(rect.width * scale)
    const height = Math.round(rect.height * scale)
    if (!surface || width !== element.width || height !== element.height) {
      density?.delete()
      surface?.delete()
      element.width = width
      element.height = height
      surface = ck.MakeOnScreenGLSurface(context!, width, height, ck.ColorSpace.SRGB)
      density = ck.MakeRenderTarget(context!, width, height)
      if (!surface || !density) { fail(); return }
    }
    if (world.width !== rect.width || world.height !== rect.height) {
      world.holds = []
      stretchFrames = 0
      sizeWorld(world, rect.width, rect.height)
    }
    request()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(element)
  resize()

  function point(event: PointerEvent) {
    const rect = element.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  function down(event: PointerEvent) {
    if (failed || event.button !== 0) return
    const { x, y } = point(event)
    if (!grab(world, event.pointerId, x, y)) return
    pointers.add(event.pointerId)
    element.setPointerCapture(event.pointerId)
    request()
  }
  function move(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return
    const { x, y } = point(event)
    drag(world, event.pointerId, x, y)
    request()
  }
  function end(event: PointerEvent) {
    if (!pointers.delete(event.pointerId)) return
    letGo(world, event.pointerId)
    request()
  }
  function lost(event: Event) {
    event.preventDefault()
    fail()
  }
  element.addEventListener('pointerdown', down)
  element.addEventListener('pointermove', move)
  element.addEventListener('pointerup', end)
  element.addEventListener('pointercancel', end)
  element.addEventListener('lostpointercapture', end)
  element.addEventListener('webglcontextlost', lost)

  return {
    configure(next: SlimeOptions) {
      if (options.paper !== next.paper) {
        paper.delete()
        paper = paperEffect!.makeShader(paperTints[next.paper])
        request()
      }
      options = next
    },
    launch() {
      const id = scoop(world, options.color, options.size)
      if (id) toss(world, id, 0, 0, true, !options.motion || preference.matches)
      request()
    },
    stretch() {
      if (!world.n || pointers.size || stretchFrames) return
      const index = Math.floor(world.n * .65)
      const x = world.x[index], y = world.y[index]
      if (!grab(world, -1, x, y)) return
      drag(world, -1, x + (x < world.width / 2 ? 72 : -72), y - 22)
      stretchFrames = 7
      request()
    },
    reset() {
      for (const pointer of pointers) {
        if (element.hasPointerCapture(pointer)) element.releasePointerCapture(pointer)
      }
      pointers.clear()
      stretchFrames = 0
      world = newWorld()
      resize()
    },
    dispose() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', end)
      element.removeEventListener('pointercancel', end)
      element.removeEventListener('lostpointercapture', end)
      element.removeEventListener('webglcontextlost', lost)
      density?.delete()
      surface?.delete()
      paper.delete()
      stamp.delete()
      paint.delete()
      kernel.delete()
      paperEffect.delete()
      effect.delete()
      context!.delete()
      ck.deleteContext(contextId)
    },
  }
}

export const SlimeCanvas = forwardRef<SlimeCanvasHandle, Props>(function SlimeCanvas({
  wasmUrl, className, label = 'Interactive slime canvas',
  color = slimeDefaults.color, size = slimeDefaults.size, paper = slimeDefaults.paper,
  motion = slimeDefaults.motion, onStatus,
}, ref) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof createSlime> | null>(null)
  const config = useRef({ color, size, paper, motion })
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  useEffect(() => {
    config.current = { color, size, paper, motion }
    engine.current?.configure(config.current)
  }, [color, size, paper, motion])
  useImperativeHandle(ref, () => ({
    launch: () => engine.current?.launch(),
    stretch: () => engine.current?.stretch(),
    reset: () => engine.current?.reset(),
  }), [])
  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let closed = false
    let failed = false
    const fail = () => {
      failed = true
      if (!closed) setStatus('error')
    }
    setStatus('loading')
    void loadCanvasKit(wasmUrl).then((ck) => {
      if (closed) return
      engine.current = createSlime(ck, element, config.current, fail)
      if (!failed) setStatus('ready')
    }).catch(fail)
    return () => {
      closed = true
      engine.current?.dispose()
      engine.current = null
    }
  }, [wasmUrl])
  useEffect(() => { onStatus?.(status) }, [onStatus, status])

  return (
    <canvas ref={canvas} className={className}
      data-slime-status={status}
      tabIndex={status === 'ready' ? 0 : -1}
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          engine.current?.launch()
        } else if (event.key.startsWith('Arrow')) {
          event.preventDefault()
          engine.current?.stretch()
        }
      }}
      style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none' }}
    />
  )
})
