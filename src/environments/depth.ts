import type { EnvCtx } from './types';
import { COL, TAU, clamp, glow, rgba } from './kit';
// Shared depth and lighting utilities. Scenes built from layers (far, mid, near) read as places rather than diagrams.
// Everything here draws with the engine's own context and is cheap: no per-frame allocation beyond gradients.
type Rgb = [number, number, number];
/** Run `draw` shifted by pointer and scroll parallax. depth 0 = far (barely moves), 1 = near (moves most). */
export function layer(c: EnvCtx, depth: number, draw: () => void) {
  const k = c.ctx; k.save(); k.translate(-c.input.px * 18 * depth, -c.input.py * 10 * depth - c.input.scroll * 60 * depth); draw(); k.restore();
}
/** Draw solid shapes (people, furniture) on top of the engine's additive light. */
export function solid(c: EnvCtx, draw: () => void) { const k = c.ctx; const was = k.globalCompositeOperation; k.globalCompositeOperation = 'source-over'; draw(); k.globalCompositeOperation = was; }
/** A ground plane that fades up into the scene, with a faint reflection of light. */
export function floor(c: EnvCtx, y: number, col: Rgb, a = 0.1) {
  const k = c.ctx; const g = k.createLinearGradient(0, y, 0, c.h); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); k.fillStyle = g; k.fillRect(0, y, c.w, c.h - y);
}
/** A soft cone of light, e.g. a stage spot or a desk lamp. */
export function lightCone(c: EnvCtx, x: number, y: number, angle: number, spread: number, len: number, col: Rgb, a: number) {
  const k = c.ctx; const g = k.createRadialGradient(x, y, 0, x, y, len); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  k.fillStyle = g; k.beginPath(); k.moveTo(x, y); k.arc(x, y, len, angle - spread / 2, angle + spread / 2); k.closePath(); k.fill();
}
/** Haze: a few soft bands drifting slowly, giving air and depth between layers. */
export function haze(c: EnvCtx, t: number, col: Rgb, a = 0.05) { for (let i = 0; i < 3; i++) glow(c, c.w * (0.2 + 0.3 * i) + Math.sin(t * 0.07 + i * 2) * c.w * 0.08, c.h * (0.35 + 0.2 * i), Math.max(c.w, c.h) * 0.35, col, a); }
/** Darken the edges so content in the middle stays readable. */
export function vignette(c: EnvCtx, strength = 0.35) { const k = c.ctx; const g = k.createRadialGradient(c.w / 2, c.h / 2, Math.min(c.w, c.h) * 0.35, c.w / 2, c.h / 2, Math.max(c.w, c.h) * 0.75); g.addColorStop(0, 'rgba(6,8,18,0)'); g.addColorStop(1, `rgba(6,8,18,${clamp(strength)})`); k.fillStyle = g; k.fillRect(0, 0, c.w, c.h); }

// ── Stylised people ──────────────────────────────────────────────────────────────────────────
// Deliberately abstract: a round head, a rounded torso, limbs as thick round-capped lines. No faces, skin tones or other assumptions about
// anyone; people are distinguished by colour and by what they are doing. Angles are in radians, 0 = pointing straight down, positive = forward.
export interface Pose { lean?: number; armF: [number, number]; armB: [number, number]; legF: [number, number]; legB: [number, number]; bob?: number }
export const POSES = {
  stand: { armF: [0.1, 0.15], armB: [-0.1, 0.1], legF: [0.05, 0], legB: [-0.05, 0] } as Pose,
  /** Walking: phase in 0..1 (one stride). */
  walk(phase: number): Pose { const s = Math.sin(phase * TAU), c = Math.cos(phase * TAU); return { lean: 0.06, bob: Math.abs(s) * 2.2, armF: [-s * 0.6, 0.35], armB: [s * 0.6, 0.35], legF: [s * 0.55, Math.max(0, -c) * 0.5], legB: [-s * 0.55, Math.max(0, c) * 0.5] }; },
  /** Seated, facing right: thighs forward, shins down. */
  sit: { lean: 0.04, armF: [0.5, 1.1], armB: [0.45, 1.05], legF: [1.45, -1.3], legB: [1.4, -1.25] } as Pose,
  /** One arm raised and waving. */
  wave(t: number): Pose { return { armF: [-2.5 + Math.sin(t * 7) * 0.25, 0.5 + Math.sin(t * 7) * 0.3], armB: [-0.1, 0.1], legF: [0.05, 0], legB: [-0.05, 0] }; },
  /** Reaching out to the right for a handshake; `u` 0..1 is how far the arm has extended. */
  reach(u: number): Pose { return { lean: 0.05 * u, armF: [1.2 + 0.3 * u, 0.15 - 0.1 * u], armB: [-0.1, 0.1], legF: [0.12, 0], legB: [-0.1, 0] }; },
  /** Typing at a desk, seated. */
  type(t: number): Pose { return { lean: 0.08, armF: [0.85 + Math.sin(t * 9) * 0.05, 0.9], armB: [0.8 + Math.sin(t * 9 + 1) * 0.05, 0.95], legF: [1.45, -1.3], legB: [1.4, -1.25] }; },
} as const;
export interface FigureOpts { x: number; y: number; s?: number; col: Rgb; flip?: boolean; pose: Pose; a?: number }
/** Draws one person with feet at (x, y). Returns the hand positions so scenes can attach objects (a cup, a book) or meet another hand. */
export function figure(c: EnvCtx, o: FigureOpts) {
  const k = c.ctx; const s = (o.s ?? 1) * 38, dir = o.flip ? -1 : 1, a = o.a ?? 0.85; const P = o.pose; const bob = P.bob ?? 0; const lean = (P.lean ?? 0) * dir;
  const hipY = o.y - s * 0.95 - bob, hipX = o.x; const shX = hipX + Math.sin(lean) * s * 0.9, shY = hipY - Math.cos(lean) * s * 0.9;
  const limb = (x: number, y: number, a1: number, a2: number, l1: number, l2: number, w: number, col: string) => {
    const e1x = x + Math.sin(a1 * dir) * l1, e1y = y + Math.cos(a1 * dir) * l1; const ang2 = a1 + a2; const e2x = e1x + Math.sin(ang2 * dir) * l2, e2y = e1y + Math.cos(ang2 * dir) * l2;
    k.strokeStyle = col; k.lineWidth = w; k.lineCap = 'round'; k.lineJoin = 'round'; k.beginPath(); k.moveTo(x, y); k.lineTo(e1x, e1y); k.lineTo(e2x, e2y); k.stroke(); return [e2x, e2y] as const;
  };
  const body = rgba(o.col, a), back = rgba(o.col, a * 0.6);
  limb(hipX, hipY, P.legB[0], P.legB[1], s * 0.48, s * 0.5, s * 0.17, back); limb(shX, shY + s * 0.05, P.armB[0], P.armB[1], s * 0.4, s * 0.38, s * 0.12, back);
  k.strokeStyle = body; k.lineWidth = s * 0.34; k.lineCap = 'round'; k.beginPath(); k.moveTo(hipX, hipY); k.lineTo(shX, shY + s * 0.08); k.stroke();
  k.fillStyle = body; k.beginPath(); k.arc(shX + Math.sin(lean) * s * 0.22, shY - s * 0.3, s * 0.2, 0, TAU); k.fill();
  limb(hipX, hipY, P.legF[0], P.legF[1], s * 0.48, s * 0.5, s * 0.17, body); const hand = limb(shX, shY + s * 0.05, P.armF[0], P.armF[1], s * 0.4, s * 0.38, s * 0.12, body);
  return { hand, head: [shX, shY - s * 0.3] as const, shoulder: [shX, shY] as const };
}
export const PEOPLE_COLORS: Rgb[] = [COL.cyan, COL.violet, COL.amber, COL.green, COL.pink, COL.blue, COL.coral, COL.gold];
