import type { EnvCtx, EnvDef } from '../types';
import { COL, TAU, clamp, count, dot, glow, ease, lerp, rgba, ring, roundRect } from '../kit';
import { figure, floor, haze, layer, lightCone, POSES, solid, vignette } from '../depth';
// PHASE V2: the core pages. Each scene is its own place, built from lit layers, solid shapes and stylised people (no faces, no assumptions about anyone).
// The composition sits in the band above the page content on a desktop and above it on a phone, and fills the rest of the page softly so nothing feels empty.
type Rgb = [number, number, number];
/** Where the focal composition sits. `u` scales a 1366-wide design down for a phone. `gy` is the ground line used by scenes with people. */
const place = (W: number, H: number) => { const d = W > 760; return { d, cx: d ? W * 0.64 : W * 0.5, gy: d ? H * 0.36 : H * 0.31, u: d ? clamp((W / 1366) * 1.15, 0.8, 1.5) : clamp((W / 390) * 0.62, 0.5, 0.8) }; };
const stroke = (c: EnvCtx, col: Rgb, a: number, w = 1) => { const k = c.ctx; k.strokeStyle = rgba(col, a); k.lineWidth = w; k.lineCap = 'round'; k.lineJoin = 'round'; };
const fill = (c: EnvCtx, col: Rgb, a: number) => { c.ctx.fillStyle = rgba(col, a); };
/** A line of "text" drawn as a rounded bar, used for pages, slides and cards. */
const bar = (c: EnvCtx, x: number, y: number, w: number, col: Rgb, a: number, th = 3) => { stroke(c, col, a, th); c.ctx.beginPath(); c.ctx.moveTo(x, y); c.ctx.lineTo(x + w, y); c.ctx.stroke(); };
const ell = (c: EnvCtx, x: number, y: number, rx: number, ry: number) => { c.ctx.beginPath(); c.ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); };
const poly = (c: EnvCtx, pts: [number, number][]) => { const k = c.ctx; k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.closePath(); };
const heart = (c: EnvCtx, x: number, y: number, s: number, col: Rgb, a: number) => { const k = c.ctx; fill(c, col, a); k.beginPath(); k.moveTo(x, y + s * 0.9); k.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.2, x, y - s * 0.35); k.bezierCurveTo(x + s * 0.6, y - s * 1.2, x + s * 1.6, y - s * 0.2, x, y + s * 0.9); k.fill(); };
const star = (c: EnvCtx, x: number, y: number, r: number, col: Rgb, a: number, rot = 0) => { const pts: [number, number][] = []; for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const an = rot - Math.PI / 2 + (i / 10) * TAU; pts.push([x + Math.cos(an) * rr, y + Math.sin(an) * rr]); } fill(c, col, a); poly(c, pts); c.ctx.fill(); };
const quad = (p0: number, p1: number, p2: number, t: number) => (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
const stars = (c: EnvCtx, list: { x: number; y: number; r: number; p: number }[], t: number, W: number, H: number, a = 0.5) => { for (const s of list) dot(c, s.x * W, s.y * H, s.r, COL.steel, a * (0.4 + 0.6 * Math.sin(t * 0.8 + s.p) ** 2)); };
const mkStars = (c: EnvCtx, n: number) => Array.from({ length: count(c, n) }, () => ({ x: c.rand(), y: c.rand(), r: 0.5 + c.rand() * 1.1, p: c.rand() * TAU }));

// ── DASHBOARD: the citizen's personal ecosystem ───────────────────────────────────────────────────────────────────────────
// A lit table of Universe districts in three rings, seen from a slight height. The citizen sits at the core; pathways run to every district and signals travel both
// ways along them. Towers rise and fall with activity. The identity-ring visualisation stays in the page; this is the world around it.
export const dashboard: EnvDef = {
  id: 'dashboard', label: 'Personal ecosystem', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const N = 9; const cols = [COL.cyan, COL.violet, COL.green, COL.amber, COL.pink, COL.blue, COL.coral, COL.gold, COL.steel]; const st = mkStars(c, 50);
    const D = Array.from({ length: N }, (_, i) => ({ ring: i % 3, a0: (i / N) * TAU + (i % 3) * 0.4, sp: (i % 3 === 1 ? -1 : 1) * (0.018 + 0.006 * (i % 3)), col: cols[i]!, ph: c.rand() * TAU }));
    const pulses: number[] = []; let nextPulse = 0.4; const blips: { i: number; born: number }[] = []; let nextBlip = 1.5;
    return {
      resize(w, h) { W = w; H = h; },
      draw(t) {
        const { cx, gy, u, d } = place(W, H); const cy = gy - 6 * u; const R = (d ? [130, 240, 350] : [100, 185, 265]).map((v) => v * u); const RY = 0.3;
        haze(c, t, COL.blue, 0.05); layer(c, 0.15, () => stars(c, st, t, W, H, 0.4));
        // the table: rings in perspective, with a soft lit floor
        layer(c, 0.35, () => { for (let r = 0; r < 3; r++) { stroke(c, COL.steel, 0.13 - r * 0.02, 1); ell(c, cx, cy, R[r]!, R[r]! * RY); c.ctx.stroke(); } glow(c, cx, cy, R[2]! * 1.1, COL.blue, 0.05); });
        const pts = D.map((q) => { const a = q.a0 + t * q.sp; return { q, x: cx + Math.cos(a) * R[q.ring]!, y: cy + Math.sin(a) * R[q.ring]! * RY, z: Math.sin(a) }; });
        // pathways: a curve from the core to each district; signals travel outward (what you do) and inward (what reaches you)
        layer(c, 0.5, () => pts.forEach((p, i) => {
          const mx = (cx + p.x) / 2 + (i % 2 ? 1 : -1) * 26 * u, my = (cy + p.y) / 2 - 22 * u; stroke(c, p.q.col, 0.11, 1); c.ctx.beginPath(); c.ctx.moveTo(cx, cy); c.ctx.quadraticCurveTo(mx, my, p.x, p.y); c.ctx.stroke();
          for (let k = 0; k < 2; k++) { const s = ((t * (0.12 + 0.03 * (i % 3)) + p.q.ph / TAU + k * 0.5) % 1); const e = i % 2 ? 1 - s : s; glow(c, quad(cx, mx, p.x, e), quad(cy, my, p.y, e), 6 * u + 2, p.q.col, 0.55); }
        }));
        // districts, back to front: a hex plinth and a tower that breathes with activity
        solid(c, () => layer(c, 0.8, () => [...pts].sort((a, b) => a.y - b.y).forEach((p) => {
          const k = c.ctx; const r = 22 * u * (0.85 + 0.15 * p.z); const act = 0.5 + 0.5 * Math.sin(t * 0.7 + p.q.ph); const h = (18 + 44 * act) * u;
          const hex: [number, number][] = Array.from({ length: 6 }, (_, i) => [p.x + Math.cos((i / 6) * TAU) * r, p.y + Math.sin((i / 6) * TAU) * r * 0.42]);
          fill(c, p.q.col, 0.12); stroke(c, p.q.col, 0.55, 1); poly(c, hex); k.fill(); k.stroke();
          const g = k.createLinearGradient(0, p.y - h, 0, p.y); g.addColorStop(0, rgba(p.q.col, 0.7)); g.addColorStop(1, rgba(p.q.col, 0.1)); k.fillStyle = g; k.fillRect(p.x - 4 * u, p.y - h, 8 * u, h);
          glow(c, p.x, p.y - h, 14 * u, p.q.col, 0.28 * act + 0.1);
        })));
        // the citizen at the core, and a ripple leaving it every few seconds
        glow(c, cx, cy, 70 * u, COL.gold, 0.22); glow(c, cx, cy, 26 * u, COL.cyan, 0.3); dot(c, cx, cy, 6 * u, COL.gold, 0.9);
        if (t > nextPulse) { nextPulse = t + 2.8; pulses.push(t); } for (let i = pulses.length - 1; i >= 0; i--) { const a = t - pulses[i]!; if (a > 5) { pulses.splice(i, 1); continue; } stroke(c, COL.gold, 0.3 * (1 - a / 5), 1.2); ell(c, cx, cy, a * 70 * u, a * 70 * u * RY); c.ctx.stroke(); }
        // activity signals: a district flashes when something happens there
        if (t > nextBlip) { nextBlip = t + 1.2 + c.rand() * 1.6; if (blips.length < 4) blips.push({ i: Math.floor(c.rand() * N), born: t }); }
        for (let i = blips.length - 1; i >= 0; i--) { const b = blips[i]!; const a = t - b.born; if (a > 1.6) { blips.splice(i, 1); continue; } const p = pts[b.i]; if (p) ring(c, p.x, p.y, 8 * u + a * 26 * u, p.q.col, 0.5 * (1 - a / 1.6), 1.4); }
        vignette(c, 0.3);
      },
    };
  },
};

// ── FEED: publishing and circulation ────────────────────────────────────────────────────────────────────────────────────────
// Posts, polls, pictures and replies drift up through lanes at different depths. Reactions bloom above them. It is a river of things people share.
export const feed: EnvDef = {
  id: 'feed', label: 'Publishing', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const kinds = ['text', 'poll', 'image', 'chat', 'text', 'poll'] as const; type Kind = (typeof kinds)[number];
    interface Card { lane: number; y: number; w: number; h: number; kind: Kind; col: Rgb; seed: number }
    const cols = [COL.pink, COL.cyan, COL.violet, COL.amber, COL.green, COL.blue]; const cards: Card[] = []; const hearts: { x: number; y: number; born: number; col: Rgb }[] = []; let next = 1;
    const lanes = () => (W > 760 ? 6 : 3);
    const build = () => { cards.length = 0; const L = lanes(); for (let l = 0; l < L; l++) { let y = c.rand() * 200 - 60; while (y < H + 200) { const kind = kinds[Math.floor(c.rand() * kinds.length)]!; const h = kind === 'image' ? 128 : kind === 'poll' ? 112 : kind === 'chat' ? 74 : 92; cards.push({ lane: l, y, w: 0, h, kind, col: cols[Math.floor(c.rand() * cols.length)]!, seed: c.rand() }); y += h + 40 + c.rand() * 60; } } };
    return {
      resize(w, h) { W = w; H = h; build(); },
      draw(t, dt) {
        const L = lanes(); const laneW = W / L; haze(c, t, COL.pink, 0.04);
        const pos = new Map<Card, { x: number; w: number; s: number }>();
        for (const cd of cards) {
          const depth = 0.55 + 0.45 * ((cd.lane * 7) % L) / Math.max(1, L - 1); const s = 0.75 + depth * 0.35; cd.w = Math.min(laneW * 0.78, 210) * s; const sp = 9 + depth * 12; cd.y -= sp * dt;
          if (cd.y < -cd.h * s - 20) { let low = 0; for (const o of cards) if (o.lane === cd.lane) low = Math.max(low, o.y + o.h * s); cd.y = Math.max(H + 20, low + 40); cd.seed = c.rand(); cd.col = cols[Math.floor(c.rand() * cols.length)]!; }
          pos.set(cd, { x: cd.lane * laneW + (laneW - cd.w) / 2 + Math.sin(t * 0.2 + cd.lane) * 6, w: cd.w, s });
        }
        solid(c, () => { const k = c.ctx; for (const cd of cards) {
          const p = pos.get(cd)!; const x = p.x, y = cd.y, w = p.w, h = cd.h * p.s; const edge = clamp(Math.min(y, H - y) / 90) * 0.9 + 0.1; const A = 0.55 * edge * (0.5 + 0.5 * p.s / 1.1);
          roundRect(c, x, y, w, h, 10); fill(c, COL.steel, 0.055 * A + 0.02); k.fill(); stroke(c, cd.col, 0.22 * A, 1); k.stroke();
          dot(c, x + 16, y + 16, 7 * p.s, cd.col, 0.8 * A); bar(c, x + 30 * p.s, y + 13 * p.s, w * 0.35, COL.steel, 0.4 * A, 3); bar(c, x + 30 * p.s, y + 21 * p.s, w * 0.2, COL.steel, 0.2 * A, 2);
          if (cd.kind === 'text') { for (let i = 0; i < 3; i++) bar(c, x + 12, y + 40 * p.s + i * 11 * p.s, w * (i === 2 ? 0.5 : 0.82 - cd.seed * 0.12), COL.steel, 0.3 * A, 3); }
          else if (cd.kind === 'poll') { for (let i = 0; i < 3; i++) { const v = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.5 + cd.seed * 9 + i * 1.7)); roundRect(c, x + 12, y + 38 * p.s + i * 20 * p.s, w - 24, 12 * p.s, 5); fill(c, COL.steel, 0.1 * A); k.fill(); roundRect(c, x + 12, y + 38 * p.s + i * 20 * p.s, (w - 24) * v, 12 * p.s, 5); fill(c, i === 0 ? cd.col : COL.steel, (i === 0 ? 0.55 : 0.25) * A); k.fill(); } }
          else if (cd.kind === 'image') { const iy = y + 36 * p.s; const g = k.createLinearGradient(x, iy, x + w, iy + 70 * p.s); g.addColorStop(0, rgba(cd.col, 0.35 * A)); g.addColorStop(1, rgba(COL.blue, 0.2 * A)); roundRect(c, x + 10, iy, w - 20, 74 * p.s, 8); k.fillStyle = g; k.fill(); fill(c, COL.steel, 0.25 * A); poly(c, [[x + 24, iy + 66 * p.s], [x + w * 0.4, iy + 30 * p.s], [x + w * 0.55, iy + 52 * p.s], [x + w * 0.7, iy + 38 * p.s], [x + w - 24, iy + 66 * p.s]]); k.fill(); }
          else { roundRect(c, x + 14, y + 36 * p.s, w * 0.62, 24 * p.s, 10); fill(c, cd.col, 0.2 * A); k.fill(); roundRect(c, x + w * 0.3, y + 58 * p.s, w * 0.62 - 14, 20 * p.s, 10); fill(c, COL.steel, 0.15 * A); k.fill(); }
        } });
        // reactions bloom above a card that happens to be on screen
        if (t > next) { next = t + 0.5 + c.rand() * 0.7; const vis = cards.filter((q) => q.y > 40 && q.y < H * 0.7); const q = vis[Math.floor(c.rand() * vis.length)]; if (q && hearts.length < 8) { const p = pos.get(q)!; hearts.push({ x: p.x + p.w - 18, y: q.y + 6, born: t, col: c.rand() > 0.5 ? COL.pink : COL.amber }); } }
        for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]!; const a = t - h.born; if (a > 2.2) { hearts.splice(i, 1); continue; } const u2 = a / 2.2; glow(c, h.x, h.y - a * 24, 16, h.col, 0.2 * (1 - u2)); heart(c, h.x + Math.sin(a * 4) * 4, h.y - a * 24, 5 * (0.6 + ease(clamp(a * 3))), h.col, 0.8 * (1 - u2)); }
        vignette(c, 0.4);
      },
    };
  },
};

// ── EXPLORE: a discovery landscape ─────────────────────────────────────────────────────────────────────────────────────────
// Ridges recede into the distance. A traveller follows a trail from beacon to beacon; as each is reached, a new path opens to a place that was not visible before.
export const explore: EnvDef = {
  id: 'explore', label: 'Discovery', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const st = mkStars(c, 60); const ridges = [{ y: 0.14, a: 26, f: 0.004, p: 0.3, col: COL.violet, al: 0.1 }, { y: 0.2, a: 34, f: 0.0055, p: 1.8, col: COL.blue, al: 0.14 }, { y: 0.27, a: 30, f: 0.007, p: 3.1, col: COL.cyan, al: 0.1 }];
    const poi = [{ x: 0.2, r: 0, kind: 0 }, { x: 0.38, r: 1, kind: 1 }, { x: 0.57, r: 2, kind: 2 }, { x: 0.74, r: 1, kind: 3 }, { x: 0.9, r: 0, kind: 1 }];
    return {
      resize(w, h) { W = w; H = h; },
      draw(t) {
        const { gy, u, d } = place(W, H); const base = gy + 20 * u; const ridgeY = (i: number, x: number) => { const r = ridges[i]!; return base - 70 * u * (3 - i) * 0.55 - (d ? 40 : 22) * u + Math.sin(x * r.f * (d ? 1 : 2.3) + r.p) * r.a * u + Math.sin(x * r.f * 2.7 + r.p * 2) * r.a * 0.4 * u; };
        haze(c, t, COL.violet, 0.05); layer(c, 0.1, () => stars(c, st, t, W, H * 0.6, 0.5));
        glow(c, W * 0.78, base - 150 * u, 160 * u, COL.amber, 0.08); dot(c, W * 0.78, base - 150 * u, 9 * u, COL.gold, 0.5);
        for (let i = 0; i < 3; i++) { const r = ridges[i]!; layer(c, 0.2 + i * 0.25, () => { const k = c.ctx; const g = k.createLinearGradient(0, base - 160 * u, 0, base + 80 * u); g.addColorStop(0, rgba(r.col, r.al + 0.04)); g.addColorStop(1, rgba(r.col, 0.01)); k.fillStyle = g; k.beginPath(); k.moveTo(-40, H); for (let x = -40; x <= W + 40; x += 14) k.lineTo(x, ridgeY(i, x)); k.lineTo(W + 40, H); k.closePath(); k.fill(); stroke(c, r.col, 0.3, 1); k.beginPath(); for (let x = -40; x <= W + 40; x += 14) (x === -40 ? k.moveTo(x, ridgeY(i, x)) : k.lineTo(x, ridgeY(i, x))); k.stroke(); }); }
        // the trail in the foreground, and the traveller moving along it
        const trailY = (x: number) => base + 26 * u + Math.sin(x * 0.006 + 1) * 10 * u + Math.sin(x * 0.015) * 3 * u; const prog = (t * 0.035) % 1.18; const tx = lerp(W * 0.05, W * 0.97, clamp(prog / 1.0));
        layer(c, 1, () => { stroke(c, COL.gold, 0.3, 2); c.ctx.setLineDash([2, 7]); c.ctx.beginPath(); for (let x = 0; x <= W; x += 12) (x === 0 ? c.ctx.moveTo(x, trailY(x)) : c.ctx.lineTo(x, trailY(x))); c.ctx.stroke(); c.ctx.setLineDash([]); });
        // destinations: each beacon lights as the traveller passes, and a branch path opens up to a place on a ridge
        poi.forEach((p, i) => {
          const x = p.x * W, reached = tx > x - 4; const lit = reached ? clamp((tx - x) / 80) : 0; const ry = ridgeY(p.r, x); const ty = trailY(x);
          layer(c, 0.2 + p.r * 0.25, () => { if (lit > 0) { stroke(c, COL.gold, 0.35 * lit, 1.4); c.ctx.setLineDash([3, 5]); c.ctx.lineDashOffset = -t * 12; c.ctx.beginPath(); c.ctx.moveTo(x, ty); c.ctx.quadraticCurveTo(x + (i % 2 ? 30 : -30) * u, (ty + ry) / 2, x, ry); c.ctx.stroke(); c.ctx.setLineDash([]); }
            const k = c.ctx; solid(c, () => { fill(c, COL.gold, 0.15 + 0.7 * lit); if (p.kind === 0) { poly(c, [[x - 9 * u, ry], [x, ry - 16 * u], [x + 9 * u, ry]]); k.fill(); } else if (p.kind === 1) { k.fillRect(x - 3 * u, ry - 22 * u, 6 * u, 22 * u); k.fillRect(x - 8 * u, ry - 26 * u, 16 * u, 5 * u); } else if (p.kind === 2) { k.beginPath(); k.arc(x, ry - 9 * u, 9 * u, Math.PI, 0); k.fill(); } else { poly(c, [[x, ry - 22 * u], [x + 8 * u, ry - 8 * u], [x, ry], [x - 8 * u, ry - 8 * u]]); k.fill(); } });
            if (lit > 0) glow(c, x, ry - 10 * u, 34 * u, COL.gold, 0.3 * lit); });
          layer(c, 1, () => { solid(c, () => { c.ctx.fillStyle = rgba(COL.steel, 0.5); c.ctx.fillRect(x - 1, ty - 22 * u, 2, 22 * u); fill(c, reached ? COL.gold : COL.steel, reached ? 0.9 : 0.35); poly(c, [[x + 1, ty - 22 * u], [x + 12 * u, ty - 18 * u], [x + 1, ty - 14 * u]]); c.ctx.fill(); }); if (reached) glow(c, x, ty - 22 * u, 26 * u, COL.gold, 0.3 * lit); });
        });
        // a beacon on the far ridge, sweeping
        const bx = W * 0.12, by = ridgeY(0, bx); layer(c, 0.2, () => lightCone(c, bx, by - 10 * u, -Math.PI / 2 + Math.sin(t * 0.5) * 1.1, 0.35, 190 * u, COL.cyan, 0.22));
        layer(c, 1, () => solid(c, () => { if (tx < W * 0.98) figure(c, { x: tx, y: trailY(tx) + 4 * u, s: 0.62 * u, col: COL.cyan, pose: POSES.walk((t * 0.9) % 1) }); }));
        // a compass whose needle drifts toward whatever is newest
        const cx2 = d ? W - 70 : W - 40, cy2 = gy - (d ? 130 : 110) * u; stroke(c, COL.steel, 0.3, 1); ell(c, cx2, cy2, 22 * u + 4, 22 * u + 4); c.ctx.stroke(); const na = -0.8 + Math.sin(t * 0.4) * 0.5; line2(c, cx2, cy2, na, 18 * u + 3, COL.gold); line2(c, cx2, cy2, na + Math.PI, 12 * u + 2, COL.steel);
        vignette(c, 0.3);
      },
    };
  },
};
function line2(c: EnvCtx, x: number, y: number, a: number, l: number, col: Rgb) { stroke(c, col, 0.7, 2); c.ctx.beginPath(); c.ctx.moveTo(x, y); c.ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.ctx.stroke(); }

// ── LEARN: someone studying, and the idea taking shape ──────────────────────────────────────────────────────────────────────
// A learner works at a desk with a lamp, a laptop and a stack of books. Ideas leave the books and land on the board behind, where a bar chart, a process and a curve
// are built in turn, while a row of steps along the top marks progress through a pathway.
export const learn: EnvDef = {
  id: 'learn', label: 'Studying', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const cols = [COL.cyan, COL.violet, COL.amber, COL.green, COL.pink]; const motes = Array.from({ length: count(c, 18) }, () => ({ p: c.rand(), sp: 0.12 + c.rand() * 0.12, col: cols[Math.floor(c.rand() * cols.length)]!, arc: 30 + c.rand() * 60 }));
    return {
      resize(w, h) { W = w; H = h; },
      draw(t) {
        const { gy, cx, u, d } = place(W, H); haze(c, t, COL.violet, 0.04); floor(c, gy, COL.violet, 0.1);
        const bx = cx - 20 * u, by = gy - 205 * u, bw = 270 * u, bh = 150 * u; const act = Math.floor(t / 7) % 3; const ap = clamp((t % 7) / 5);
        // the board: three acts
        layer(c, 0.4, () => { const k = c.ctx; roundRect(c, bx, by, bw, bh, 8); fill(c, COL.blue, 0.07); k.fill(); stroke(c, COL.blue, 0.4, 1.2); k.stroke(); glow(c, bx + bw / 2, by + bh / 2, bw * 0.7, COL.blue, 0.05);
          if (act === 0) { for (let i = 0; i < 5; i++) { const v = [0.35, 0.55, 0.45, 0.8, 0.65][i]! * ease(clamp(ap * 1.4 - i * 0.12)); fill(c, cols[i]!, 0.55); k.fillRect(bx + 28 * u + i * 40 * u, by + bh - 24 * u - v * (bh - 56 * u), 24 * u, v * (bh - 56 * u)); } bar(c, bx + 18 * u, by + bh - 22 * u, bw - 36 * u, COL.steel, 0.4, 2); bar(c, bx + 24 * u, by + 20 * u, 90 * u, COL.steel, 0.4, 3); }
          else if (act === 1) { const bxs = [[0.08, 0.3], [0.4, 0.55], [0.72, 0.3]] as const; bxs.forEach(([fx, fy], i) => { const a = ease(clamp(ap * 2 - i * 0.5)); roundRect(c, bx + bw * fx, by + bh * fy, 56 * u, 34 * u, 6); stroke(c, cols[i]!, 0.7 * a, 1.5); k.stroke(); fill(c, cols[i]!, 0.15 * a); k.fill(); if (i < 2) { const e = ease(clamp(ap * 2 - i * 0.5 - 0.4)); line2(c, bx + bw * fx + 58 * u, by + bh * 0.5 + (i ? -8 : 0) * u, 0, 26 * u * e, COL.gold); } }); }
          else { stroke(c, COL.cyan, 0.8, 2); k.beginPath(); const n = Math.floor(ap * 60); for (let i = 0; i <= n; i++) { const x = bx + 20 * u + (i / 60) * (bw - 40 * u); const y = by + bh - 30 * u - (Math.sin(i / 60 * Math.PI * 1.6) * 0.5 + 0.5) * (bh - 70 * u); i ? k.lineTo(x, y) : k.moveTo(x, y); } k.stroke(); bar(c, bx + 20 * u, by + bh - 24 * u, bw - 40 * u, COL.steel, 0.4, 2); line2(c, bx + 20 * u, by + 20 * u, Math.PI / 2, bh - 44 * u, COL.steel); }
          for (let i = 0; i < 5; i++) { const lit = i <= (Math.floor(t / 7) % 5); dot(c, bx + 24 * u + i * 20 * u, by - 12 * u, 4 * u, lit ? COL.gold : COL.steel, lit ? 0.9 : 0.35); if (i < 4) bar(c, bx + 28 * u + i * 20 * u, by - 12 * u, 12 * u, COL.steel, 0.3, 1.5); } });
        // books, desk, laptop, lamp
        const dx = cx - 60 * u, dTop = gy - 46 * u;
        solid(c, () => { const k = c.ctx; k.fillStyle = rgba(COL.steel, 0.35); k.fillRect(dx, dTop, 190 * u, 5 * u); k.fillRect(dx + 8 * u, dTop, 4 * u, 46 * u); k.fillRect(dx + 178 * u, dTop, 4 * u, 46 * u);
          [[COL.violet, 52], [COL.amber, 44], [COL.green, 38]].forEach(([col, w], i) => { fill(c, col as Rgb, 0.7); k.fillRect(dx + 120 * u + (i % 2) * 3 * u, dTop - (i + 1) * 9 * u, (w as number) * u * 0.8, 8 * u); });
          roundRect(c, dx + 40 * u, dTop - 30 * u, 44 * u, 30 * u, 3); fill(c, COL.cyan, 0.12 + 0.05 * Math.sin(t * 2)); k.fill(); stroke(c, COL.cyan, 0.6, 1); k.stroke(); k.fillStyle = rgba(COL.steel, 0.5); k.fillRect(dx + 34 * u, dTop - 2 * u, 56 * u, 2 * u);
          stroke(c, COL.steel, 0.6, 2); k.beginPath(); k.moveTo(dx + 168 * u, dTop); k.lineTo(dx + 160 * u, dTop - 40 * u); k.lineTo(dx + 142 * u, dTop - 50 * u); k.stroke(); });
        lightCone(c, dx + 142 * u, dTop - 50 * u, Math.PI * 0.62, 1.1, 110 * u, COL.amber, 0.22); glow(c, dx + 142 * u, dTop - 50 * u, 16 * u, COL.amber, 0.5);
        solid(c, () => { figure(c, { x: dx + 6 * u, y: gy, s: 1.05 * u * 0.9, col: COL.violet, pose: POSES.type(t) }); });
        // ideas leave the books and land on the board
        for (const m of motes) { const p = (t * m.sp + m.p) % 1; const sx = dx + 135 * u, sy = dTop - 40 * u, ex = bx + bw * (0.2 + 0.6 * ((m.p * 5) % 1)), ey = by + bh * 0.5; const x = quad(sx, (sx + ex) / 2, ex, p), y = quad(sy, Math.min(sy, ey) - m.arc * u, ey, p); glow(c, x, y, 7 * u + 2, m.col, 0.6 * Math.sin(p * Math.PI)); }
        vignette(c, 0.3);
        if (!d) return;
        // a second reading nook for wide screens: a shelf with books being picked
        layer(c, 0.6, () => { for (let i = 0; i < 9; i++) { const h = (34 + ((i * 17) % 18)) * u; solid(c, () => { fill(c, cols[i % 5]!, 0.45); c.ctx.fillRect(cx + 270 * u + i * 15 * u, gy - 120 * u - h * 0.0 - (i === Math.floor(t / 3) % 9 ? 8 * u : 0) - h, 12 * u, h); }); } solid(c, () => { c.ctx.fillStyle = rgba(COL.steel, 0.4); c.ctx.fillRect(cx + 264 * u, gy - 120 * u, 148 * u, 3 * u); }); });
      },
    };
  },
};

// ── OPPORTUNITIES: from discovery to outcome ─────────────────────────────────────────────────────────────────────────────────
// Three doors stand along a road: discover, apply, outcome. Opportunity cards fall toward the first door, someone walks the road and pauses at each, and each door opens
// onto a light as they arrive.
export const opportunities: EnvDef = {
  id: 'opportunities', label: 'Progression', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const cards = Array.from({ length: count(c, 7) + 2 }, () => ({ p: c.rand(), x: c.rand(), col: [COL.cyan, COL.amber, COL.green, COL.pink, COL.violet][Math.floor(c.rand() * 5)]! }));
    return {
      resize(w, h) { W = w; H = h; },
      draw(t) {
        const { gy, u, d } = place(W, H); const x0 = d ? W * 0.5 : W * 0.12, x1 = d ? W * 0.95 : W * 0.9; const doors = [0, 1, 2].map((i) => lerp(x0 + 40 * u, x1 - 40 * u, i / 2)); const names = [COL.cyan, COL.amber, COL.green] as Rgb[];
        haze(c, t, COL.amber, 0.04); floor(c, gy, COL.amber, 0.1); stroke(c, COL.gold, 0.3, 1.5); c.ctx.beginPath(); c.ctx.moveTo(x0, gy); c.ctx.lineTo(x1, gy); c.ctx.stroke();
        const cyc = 18, ph = (t % cyc) / cyc; const wx = lerp(x0, x1 - 20 * u, ease(clamp(ph / 0.85))); const stage = wx > doors[2]! - 30 * u ? 2 : wx > doors[1]! - 30 * u ? 1 : wx > doors[0]! - 30 * u ? 0 : -1;
        doors.forEach((x, i) => {
          const open = i <= stage ? ease(clamp((wx - (x - 70 * u)) / (60 * u))) : 0; const w = 62 * u, h = 118 * u;
          layer(c, 0.5, () => { glow(c, x, gy - h / 2, 90 * u, names[i]!, 0.04 + 0.2 * open); if (open > 0) lightCone(c, x, gy - h / 2, 0, 1.6, 150 * u, names[i]!, 0.18 * open); solid(c, () => { const k = c.ctx; roundRect(c, x - w / 2, gy - h, w, h, 8); fill(c, names[i]!, 0.1 + 0.25 * open); k.fill(); stroke(c, names[i]!, 0.7, 1.5); k.stroke();
            k.save(); k.beginPath(); k.rect(x - w / 2, gy - h, w, h); k.clip(); k.fillStyle = rgba(COL.steel, 0.4); poly(c, [[x - w / 2, gy - h], [x - w / 2 + w * (1 - open * 0.85), gy - h + 6 * u], [x - w / 2 + w * (1 - open * 0.85), gy - 4 * u], [x - w / 2, gy]]); k.fill(); k.restore(); }); });
          // the sign above each door says what happens there, drawn as an icon
          const sy = gy - h - 22 * u; stroke(c, names[i]!, 0.8, 1.6); const k = c.ctx; if (i === 0) { k.beginPath(); k.arc(x - 2 * u, sy - 2 * u, 8 * u, 0, TAU); k.moveTo(x + 4 * u, sy + 4 * u); k.lineTo(x + 11 * u, sy + 11 * u); k.stroke(); } else if (i === 1) { roundRect(c, x - 8 * u, sy - 11 * u, 16 * u, 22 * u, 2); k.stroke(); bar(c, x - 4 * u, sy - 4 * u, 8 * u, names[i]!, 0.8, 1.5); bar(c, x - 4 * u, sy + 2 * u, 8 * u, names[i]!, 0.8, 1.5); } else star(c, x, sy, 10 * u, names[i]!, 0.8, t * 0.5);
        });
        // opportunities fall into the first door, shrinking as they are taken in
        layer(c, 0.7, () => solid(c, () => { for (const q of cards) { const p = (t * 0.07 + q.p) % 1; const x = lerp(x0 - 20 * u + q.x * 160 * u, doors[0]!, ease(p)); const y = lerp(gy - 210 * u, gy - 60 * u, p); const s = 1 - 0.5 * p; roundRect(c, x - 14 * u * s, y - 9 * u * s, 28 * u * s, 18 * u * s, 3); fill(c, q.col, 0.4 * (1 - p * 0.5)); c.ctx.fill(); bar(c, x - 9 * u * s, y - 2 * u * s, 14 * u * s, COL.steel, 0.5, 1.5); } }));
        solid(c, () => { const pausing = [0, 1, 2].some((i) => Math.abs(wx - (doors[i]! - 34 * u)) < 8 * u); figure(c, { x: wx, y: gy + 2, s: 0.78 * u, col: COL.gold, pose: pausing ? POSES.stand : POSES.walk((t * 1.1) % 1) }); });
        if (stage === 2 && ph > 0.9) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = (ph - 0.9) * 10 * 40 * u; glow(c, doors[2]! + Math.cos(a) * r, gy - 100 * u + Math.sin(a) * r, 5, COL.gold, 0.6 * (1 - (ph - 0.9) * 10)); }
        vignette(c, 0.3);
      },
    };
  },
};

// ── MENTORS: guidance walking uphill together ───────────────────────────────────────────────────────────────────────────────
// A mentor and someone they guide climb a rising path. Now and then they stop, the mentor reaches back, and a lantern is passed on; the steps ahead light up. Behind them,
// a circle of people sits around a lamp, learning from one another.
export const mentors: EnvDef = {
  id: 'mentors', label: 'Guidance', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const st = mkStars(c, 36);
    return {
      resize(w, h) { W = w; H = h; },
      draw(t) {
        const { gy, u, d } = place(W, H); const x0 = d ? W * 0.5 : W * 0.04, x1 = d ? W * 0.96 : W * 0.96; const slope = (d ? 0.12 : 0.16); const gyAt = (x: number) => gy + 40 * u - (x - x0) * slope; haze(c, t, COL.amber, 0.04); layer(c, 0.1, () => stars(c, st, t, W, H * 0.5, 0.4));
        // the hill
        layer(c, 0.5, () => { const k = c.ctx; const g = k.createLinearGradient(0, gyAt(x0) - 40, 0, H); g.addColorStop(0, rgba(COL.amber, 0.1)); g.addColorStop(0.35, rgba(COL.amber, 0.02)); g.addColorStop(1, rgba(COL.amber, 0)); k.fillStyle = g; k.beginPath(); k.moveTo(x0 - 80, H); for (let x = x0 - 80; x <= x1 + 40; x += 20) k.lineTo(x, gyAt(x) + Math.sin(x * 0.02) * 2); k.lineTo(x1 + 40, H); k.closePath(); k.fill(); stroke(c, COL.gold, 0.4, 1.5); k.beginPath(); for (let x = x0 - 80; x <= x1 + 40; x += 20) (x === x0 - 80 ? k.moveTo(x, gyAt(x)) : k.lineTo(x, gyAt(x))); k.stroke(); });
        // the walk: a cycle of walking, stopping for the hand-over, walking on
        const cyc = 16, ph = (t % cyc) / cyc; const walkU = ph < 0.35 ? ph / 0.35 * 0.5 : ph < 0.65 ? 0.5 : 0.5 + (ph - 0.65) / 0.35 * 0.5; const mx = lerp(x0 + 40 * u, x1 - 120 * u, walkU), stopped = ph >= 0.35 && ph < 0.65; const give = stopped ? clamp((ph - 0.4) / 0.15) : 0; const accept = stopped ? clamp((ph - 0.55) / 0.08) : ph >= 0.65 ? 1 : 0;
        const ex = mx - 62 * u; // the learner follows slightly behind and below
        for (let i = 0; i < 9; i++) { const sx = lerp(mx + 40 * u, x1, i / 8), lit = ph >= 0.65 ? clamp((ph - 0.65) * 5 - i * 0.12) : 0; layer(c, 0.8, () => { stroke(c, COL.gold, 0.15 + 0.5 * lit, 3); c.ctx.beginPath(); c.ctx.moveTo(sx - 8 * u, gyAt(sx) + 3); c.ctx.lineTo(sx + 8 * u, gyAt(sx) + 3 - 8 * u * slope * 1.5); c.ctx.stroke(); if (lit > 0) glow(c, sx, gyAt(sx), 18 * u, COL.gold, 0.2 * lit); }); }
        layer(c, 1, () => solid(c, () => {
          const walk = stopped ? POSES.stand : POSES.walk((t * 0.9) % 1); const m = figure(c, { x: mx, y: gyAt(mx), s: 1.0 * u, col: COL.gold, pose: stopped && give > 0 ? POSES.reach(give) : walk });
          const l = figure(c, { x: ex, y: gyAt(ex), s: 0.8 * u, col: COL.cyan, pose: stopped && accept > 0.5 ? POSES.reach(0.6) : walk });
          // the lantern: starts in the mentor's hand, passes to the learner, and then burns brighter on them
          const lx = lerp(m.hand[0], l.hand[0] + 4 * u, ease(accept)), ly = lerp(m.hand[1], l.hand[1], ease(accept)); const bright = ph >= 0.65 ? 1 : accept; glow(c, lx, ly, (14 + 22 * bright) * u, COL.amber, 0.5 + 0.3 * bright); dot(c, lx, ly, 3.5 * u, COL.gold, 0.95);
        }));
        // the circle: people seated round a lamp, further back and softer
        const cx = d ? W * 0.43 : W * 0.2, cyy = gy + 10 * u; if (d || W > 320) layer(c, 0.3, () => { glow(c, cx, cyy - 14 * u, 70 * u, COL.amber, 0.14 + 0.04 * Math.sin(t * 2)); dot(c, cx, cyy - 14 * u, 4 * u, COL.gold, 0.8); solid(c, () => { for (let i = 0; i < 5; i++) { const a = Math.PI * (0.1 + 0.8 * i / 4); const px = cx + Math.cos(a + Math.PI) * 48 * u, side = px < cx; figure(c, { x: px, y: cyy + Math.sin(a) * 5 * u, s: 0.4 * u, col: [COL.cyan, COL.violet, COL.green, COL.pink, COL.blue][i]!, flip: !side, pose: POSES.sit, a: 0.6 }); } }); });
        vignette(c, 0.3);
      },
    };
  },
};

// ── EVENTS: a conference as people arrive ───────────────────────────────────────────────────────────────────────────────────
// A speaker on a lit stage, slides changing on the screen behind, rows of audience with the occasional raised hand, bunting overhead, and people still walking in. A board at the
// side runs down to the start and a strip of sessions marks what is on now. It is a conference, not a cinema and not a theatre.
export const events: EnvDef = {
  id: 'events', label: 'Gathering', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const aud = Array.from({ length: 14 }, (_, i) => ({ row: i % 2, i: Math.floor(i / 2), col: [COL.cyan, COL.violet, COL.amber, COL.green, COL.pink, COL.blue, COL.coral][i % 7]!, hand: c.rand() * 30 })); const arrivals = [0, 1, 2].map((i) => ({ p: i / 3, col: [COL.coral, COL.green, COL.pink][i]! }));
    return {
      resize(w, h) { W = w; H = h; },
      draw(t) {
        const { gy, cx, u, d } = place(W, H); const sx = d ? cx + 60 * u : cx - 30 * u; haze(c, t, COL.coral, 0.03); floor(c, gy, COL.coral, 0.1);
        // bunting along a gentle curve
        layer(c, 0.3, () => { const y0 = gy - 235 * u, n = d ? 14 : 12, bx0 = d ? W * 0.4 : 0, bw0 = W - bx0; stroke(c, COL.steel, 0.3, 1); c.ctx.beginPath(); for (let i = 0; i <= n; i++) { const x = bx0 + (i / n) * bw0; const y = y0 + Math.sin((i / n) * Math.PI) * 18 * u; i ? c.ctx.lineTo(x, y) : c.ctx.moveTo(x, y); } c.ctx.stroke(); for (let i = 0; i < n; i++) { const x = bx0 + ((i + 0.5) / n) * bw0; const y = y0 + Math.sin(((i + 0.5) / n) * Math.PI) * 18 * u; const sw = Math.sin(t * 1.1 + i) * 2; fill(c, [COL.coral, COL.amber, COL.cyan, COL.violet][i % 4]!, 0.5); poly(c, [[x - 7 * u, y], [x + 7 * u, y], [x + sw, y + 16 * u]]); c.ctx.fill(); } });
        // the stage, its lights and the screen
        const sw = 240 * u; lightCone(c, sx - 80 * u, gy - 250 * u, Math.PI * 0.5 + Math.sin(t * 0.4) * 0.12, 0.5, 260 * u, COL.amber, 0.2); lightCone(c, sx + 100 * u, gy - 250 * u, Math.PI * 0.5 - Math.sin(t * 0.4 + 1) * 0.12, 0.5, 260 * u, COL.cyan, 0.16);
        layer(c, 0.5, () => { const k = c.ctx; const slide = Math.floor(t / 4) % 3; roundRect(c, sx - sw / 2, gy - 215 * u, sw, 120 * u, 6); fill(c, COL.blue, 0.1); k.fill(); stroke(c, COL.blue, 0.55, 1.2); k.stroke(); glow(c, sx, gy - 155 * u, sw * 0.6, COL.blue, 0.08);
          if (slide === 0) { bar(c, sx - sw * 0.4, gy - 190 * u, sw * 0.5, COL.gold, 0.7, 4); bar(c, sx - sw * 0.4, gy - 174 * u, sw * 0.7, COL.steel, 0.4, 3); bar(c, sx - sw * 0.4, gy - 164 * u, sw * 0.6, COL.steel, 0.4, 3); }
          else if (slide === 1) { for (let i = 0; i < 4; i++) { fill(c, [COL.cyan, COL.amber, COL.green, COL.pink][i]!, 0.55); k.fillRect(sx - sw * 0.38 + i * 28 * u * (sw / 240 / u), gy - 112 * u - (24 + 12 * i) * u, 18 * u, (24 + 12 * i) * u); } }
          else { stroke(c, COL.violet, 0.7, 1.5); ell(c, sx - 40 * u, gy - 152 * u, 26 * u, 26 * u); k.stroke(); ell(c, sx + 40 * u, gy - 152 * u, 26 * u, 26 * u); k.stroke(); stroke(c, COL.gold, 0.7, 1.5); k.beginPath(); k.moveTo(sx - 14 * u, gy - 152 * u); k.lineTo(sx + 14 * u, gy - 152 * u); k.stroke(); } });
        solid(c, () => { c.ctx.fillStyle = rgba(COL.steel, 0.3); c.ctx.fillRect(sx - sw / 2, gy - 12 * u, sw, 12 * u); c.ctx.fillRect(sx - 52 * u, gy - 50 * u, 4 * u, 38 * u); c.ctx.fillRect(sx - 56 * u, gy - 52 * u, 24 * u, 4 * u);
          figure(c, { x: sx - 62 * u, y: gy - 12 * u, s: 0.78 * u, col: COL.gold, pose: Math.sin(t * 0.6) > 0.55 ? POSES.wave(t) : POSES.stand }); });
        // audience in two rows, some with a hand raised; their backs are to us so they all face the stage
        solid(c, () => { for (const a of aud) { const x = sx - 150 * u + a.i * 44 * u * (d ? 1 : 0.8) + a.row * 20 * u, y = gy + (a.row ? 40 : 18) * u; const up = Math.sin(t * 0.4 + a.hand) > 0.9; figure(c, { x, y, s: 0.58 * u, col: a.col, flip: x > sx, pose: up ? POSES.wave(t + a.hand) : POSES.sit, a: a.row ? 0.55 : 0.75 }); } });
        // people still arriving
        solid(c, () => { for (const q of arrivals) { const p = (t * 0.045 + q.p) % 1; figure(c, { x: lerp(W + 20, sx + 160 * u, p), y: gy + 60 * u, s: 0.55 * u, col: q.col, flip: true, pose: POSES.walk((t * 1.1 + q.p) % 1), a: 0.7 * Math.sin(p * Math.PI) + 0.1 }); } });
        // countdown board and the session strip
        const bx = d ? W - 190 : W - 112, by = gy - 150 * u; layer(c, 0.7, () => { const k = c.ctx; roundRect(c, bx, by, 96 * u + 40, 58 * u, 6); fill(c, COL.coral, 0.08); k.fill(); stroke(c, COL.coral, 0.5, 1); k.stroke(); const s = 3599 - Math.floor(t * 4) % 3600; const mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0'); k.font = `600 ${Math.round(22 * u + 4)}px ui-monospace, monospace`; k.fillStyle = rgba(COL.coral, 0.9); k.textAlign = 'center'; k.fillText(`${mm}:${ss}`, bx + 48 * u + 20, by + 38 * u); for (let i = 0; i < 4; i++) { const on = i === Math.floor(t / 6) % 4; roundRect(c, bx + 6 * u + i * (26 * u + 7), by + 46 * u, 22 * u + 6, 6 * u, 2); fill(c, on ? COL.amber : COL.steel, on ? 0.8 : 0.25); k.fill(); } });
        vignette(c, 0.3);
      },
    };
  },
};

// ── IDENTITIES: many selves, one person ─────────────────────────────────────────────────────────────────────────────────────
// A row of archways, each its own colour and shape, joined by ribbons of light. One person walks beneath them and takes on the colour of each, then returns. It is about choosing
// who you are in different places, not about changing who you are.
export const identities: EnvDef = {
  id: 'identities', label: 'Identity', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const cols = [COL.cyan, COL.violet, COL.amber, COL.green, COL.pink];
    return {
      resize(w, h) { W = w; H = h; },
      draw(t) {
        const { gy, u, d } = place(W, H); const n = d ? 5 : 4; const x0 = d ? W * 0.3 : W * 0.14, x1 = d ? W * 0.95 : W * 0.88; const xs = Array.from({ length: n }, (_, i) => lerp(x0, x1, i / (n - 1))); haze(c, t, COL.violet, 0.04); floor(c, gy, COL.violet, 0.1);
        const cyc = n * 4, p = (t % (cyc * 1.0)) / cyc; const wx = lerp(x0 - 30 * u, x1 + 30 * u, p); const f = clamp((wx - x0) / (x1 - x0)) * (n - 1); const i0 = Math.min(n - 2, Math.floor(f)); const col = [0, 1, 2].map((k) => lerp(cols[i0 % 5]![k]!, cols[(i0 + 1) % 5]![k]!, ease(f - i0))) as Rgb;
        // ribbons joining the arches
        layer(c, 0.5, () => { for (let i = 0; i < n - 1; i++) { const h = 150 * u; stroke(c, cols[i]!, 0.25, 1.5); c.ctx.beginPath(); c.ctx.moveTo(xs[i]!, gy - h); c.ctx.quadraticCurveTo((xs[i]! + xs[i + 1]!) / 2, gy - h - 34 * u + Math.sin(t * 0.8 + i) * 6 * u, xs[i + 1]!, gy - h); c.ctx.stroke(); const s = (t * 0.2 + i * 0.3) % 1; glow(c, quad(xs[i]!, (xs[i]! + xs[i + 1]!) / 2, xs[i + 1]!, s), quad(gy - h, gy - h - 34 * u, gy - h, s), 7 * u + 2, cols[i]!, 0.6); } });
        xs.forEach((x, i) => {
          const near = Math.abs(wx - x) < 50 * u ? 1 - Math.abs(wx - x) / (50 * u) : 0; const w = 62 * u, h = 112 * u; const col2 = cols[i % 5]!;
          layer(c, 0.5, () => { glow(c, x, gy - h * 0.5, 80 * u, col2, 0.05 + 0.2 * near); solid(c, () => { const k = c.ctx; k.beginPath(); k.moveTo(x - w / 2, gy);
            if (i % 5 === 0) { k.lineTo(x - w / 2, gy - h + w / 2); k.arc(x, gy - h + w / 2, w / 2, Math.PI, 0); } else if (i % 5 === 1) { k.lineTo(x - w / 2, gy - h + 16 * u); k.lineTo(x, gy - h - 10 * u); k.lineTo(x + w / 2, gy - h + 16 * u); } else if (i % 5 === 2) { k.lineTo(x - w / 2, gy - h); k.lineTo(x + w / 2, gy - h); } else if (i % 5 === 3) { k.lineTo(x - w / 2, gy - h + 10 * u); k.lineTo(x - w / 2 + 12 * u, gy - h); k.lineTo(x + w / 2 - 12 * u, gy - h); k.lineTo(x + w / 2, gy - h + 10 * u); } else { k.lineTo(x - w / 2, gy - h + 24 * u); k.quadraticCurveTo(x, gy - h - 22 * u, x + w / 2, gy - h + 24 * u); }
            k.lineTo(x + w / 2, gy); k.closePath(); fill(c, col2, 0.06 + 0.2 * near); k.fill(); stroke(c, col2, 0.75, 1.6); k.stroke(); });
            // a small badge above each: a different shape for a different self
            const by = gy - h - 30 * u; fill(c, col2, 0.85); const k = c.ctx; if (i % 5 === 0) { k.beginPath(); k.arc(x, by, 6 * u, 0, TAU); k.fill(); } else if (i % 5 === 1) { poly(c, [[x, by - 7 * u], [x + 7 * u, by + 6 * u], [x - 7 * u, by + 6 * u]]); k.fill(); } else if (i % 5 === 2) { k.fillRect(x - 6 * u, by - 6 * u, 12 * u, 12 * u); } else if (i % 5 === 3) { poly(c, [[x, by - 8 * u], [x + 7 * u, by], [x, by + 8 * u], [x - 7 * u, by]]); k.fill(); } else star(c, x, by, 8 * u, col2, 0.85); });
        });
        solid(c, () => { if (wx < x1 + 20 * u) figure(c, { x: wx, y: gy + 3, s: 0.8 * u, col, pose: POSES.walk((t * 1.0) % 1) }); });
        vignette(c, 0.3);
      },
    };
  },
};

// ── PROFILE: a personal room ────────────────────────────────────────────────────────────────────────────────────────────────
// A figure in the middle (a plain silhouette: no face, no assumptions) wearing a ring of achievements that turns slowly. Skills fill as arcs behind them, stepping stones mark
// the milestones along the floor, friends wave from the edges and interests drift past as different shapes. Nothing here reads from the person's actual details: it frames
// whatever they put on the page without guessing anything about them.
export const profileV2: EnvDef = {
  id: 'profile@v2', label: 'Personal room', focus: 'calm',
  create(c) {
    let W = 1, H = 1; const interests = Array.from({ length: count(c, 9) }, (_, i) => ({ x: c.rand(), y: 0.05 + c.rand() * 0.45, k: i % 5, ph: c.rand() * TAU, col: [COL.cyan, COL.pink, COL.amber, COL.green, COL.violet][i % 5]! }));
    const skills = [0.9, 0.7, 0.55, 0.8, 0.4]; const medals = [COL.gold, COL.cyan, COL.pink, COL.green, COL.amber, COL.violet];
    return {
      resize(w, h) { W = w; H = h; },
      draw(t) {
        const { gy, cx, u, d } = place(W, H); const px = d ? cx + 40 * u : W * 0.5; haze(c, t, COL.violet, 0.05); floor(c, gy, COL.gold, 0.08);
        layer(c, 0.2, () => { for (const q of interests) { const x = q.x * W + Math.sin(t * 0.2 + q.ph) * 14, y = q.y * H * 0.75 + Math.cos(t * 0.27 + q.ph) * 10, s = 7 * u + 2; stroke(c, q.col, 0.45, 1.3); const k = c.ctx; k.beginPath(); if (q.k === 0) k.arc(x, y, s, 0, TAU); else if (q.k === 1) { k.moveTo(x, y - s); k.lineTo(x + s, y + s); k.lineTo(x - s, y + s); k.closePath(); } else if (q.k === 2) k.rect(x - s, y - s, 2 * s, 2 * s); else if (q.k === 3) { k.moveTo(x, y - s * 1.2); k.lineTo(x + s, y); k.lineTo(x, y + s * 1.2); k.lineTo(x - s, y); k.closePath(); } else { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; i ? k.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s) : k.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } k.closePath(); } k.stroke(); } });
        // skills: arcs that fill and breathe behind the figure
        layer(c, 0.45, () => { skills.forEach((v, i) => { const r = (62 + i * 15) * u; stroke(c, COL.steel, 0.1, 5 * u * 0.5 + 1); c.ctx.beginPath(); c.ctx.arc(px, gy - 96 * u, r, Math.PI * 1.05, Math.PI * 1.95); c.ctx.stroke(); stroke(c, medals[i]!, 0.6, 5 * u * 0.5 + 1); c.ctx.beginPath(); c.ctx.arc(px, gy - 96 * u, r, Math.PI * 1.05, Math.PI * (1.05 + 0.9 * v * (0.92 + 0.08 * Math.sin(t * 0.6 + i)))); c.ctx.stroke(); }); glow(c, px, gy - 96 * u, 130 * u, COL.violet, 0.08); });
        // the person, and their ring of achievements turning in perspective
        solid(c, () => { const k = c.ctx; k.fillStyle = rgba(COL.violet, 0.85); k.beginPath(); k.arc(px, gy - 128 * u, 17 * u, 0, TAU); k.fill(); k.beginPath(); k.moveTo(px - 36 * u, gy - 52 * u); k.quadraticCurveTo(px - 34 * u, gy - 106 * u, px, gy - 106 * u); k.quadraticCurveTo(px + 34 * u, gy - 106 * u, px + 36 * u, gy - 52 * u); k.closePath(); k.fillStyle = rgba(COL.violet, 0.6); k.fill(); });
        const order = medals.map((col, i) => { const a = t * 0.35 + (i / medals.length) * TAU; return { col, i, x: px + Math.cos(a) * 74 * u, y: gy - 70 * u + Math.sin(a) * 18 * u, z: Math.sin(a) }; }).sort((a, b) => a.z - b.z);
        stroke(c, COL.gold, 0.18, 1); ell(c, px, gy - 70 * u, 74 * u, 18 * u); c.ctx.stroke();
        for (const m of order) { const s = (9 + 3 * m.z) * u; glow(c, m.x, m.y, s * 2.4, m.col, 0.25); solid(c, () => { dot(c, m.x, m.y, s, m.col, 0.9); }); star(c, m.x, m.y, s * 0.7, [10, 12, 30] as Rgb, 0.85, t * 0.3); }
        // milestones: stepping stones; the marker moves to the next as time passes
        const sx0 = px - 190 * u, sx1 = px + 190 * u; const cur = Math.floor(t / 3.5) % 6; for (let i = 0; i < 6; i++) { const x = lerp(sx0, sx1, i / 5), done = i <= cur; solid(c, () => { fill(c, done ? COL.gold : COL.steel, done ? 0.7 : 0.25); ell(c, x, gy + 12 * u, 13 * u, 4 * u); c.ctx.fill(); }); if (i === cur) { glow(c, x, gy + 4 * u, 24 * u, COL.gold, 0.35); star(c, x, gy - 10 * u + Math.sin(t * 3) * 2, 6 * u, COL.gold, 0.9, t); } }
        // friends at the edges, one waving now and then
        if (d) solid(c, () => { [[-300, COL.cyan], [-250, COL.green], [250, COL.pink], [310, COL.amber]].forEach(([dx, col], i) => figure(c, { x: px + (dx as number) * u, y: gy + 20 * u, s: 0.5 * u, col: col as Rgb, flip: (dx as number) > 0, pose: Math.floor(t / 2 + i) % 4 === i ? POSES.wave(t) : POSES.stand, a: 0.55 })); });
        vignette(c, 0.3);
      },
    };
  },
};

export const CORE_ENVS: EnvDef[] = [dashboard, feed, explore, learn, opportunities, mentors, events, identities, profileV2];
