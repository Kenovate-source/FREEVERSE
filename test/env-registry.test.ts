// Visual architecture contract (Phase V1): every scene is registered, described and drawable; every destination is accounted for; rollback works.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ALL } from '../src/environments/registry';
import { ENV_META, ENV_ACTIVE, resolveVersion } from '../src/lib/env-meta';
import { envResolve, envFor } from '../src/lib/env-map';
import { ROUTES } from '../src/lib/routes';
import { UNIVERSES } from '../shared/universes';
import { SPACE_DESIGN } from '../shared/space-design';
import { figure, POSES, layer, solid, floor, lightCone, haze, vignette } from '../src/environments/depth';
import type { EnvCtx, EnvMode, EnvQuality } from '../src/environments/types';

// A canvas context that accepts any call, so a scene can be drawn without a browser.
const stubCtx = () => new Proxy({} as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => undefined), set: (t, k, v) => { t[k as string] = v; return true; } }) as unknown as CanvasRenderingContext2D;
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

describe('environment registry', () => {
  test('ids are unique and every scene has a description and a status', () => {
    const ids = ALL.map((e) => e.id); assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) { const m = ENV_META[id.replace(/@v\d+$/, '')]; assert.ok(m, `${id} has no entry in env-meta`); assert.ok(m.concept.length > 5 && m.motion.length > 4 && m.palette.length > 0); }
  });
  test('every description belongs to a registered scene', () => { const ids = new Set(ALL.map((e) => e.id.replace(/@v\d+$/, ''))); for (const k of Object.keys(ENV_META)) assert.ok(ids.has(k), `${k} is described but not registered`); });
  test('every scene can be created and drawn in every mode and quality without throwing', () => {
    for (const def of ALL) for (const mode of ['full', 'calm', 'still'] as EnvMode[]) for (const quality of ['high', 'medium', 'low'] as EnvQuality[]) for (const [w, h] of [[1366, 900], [390, 844]] as const) {
      const c: EnvCtx = { ctx: stubCtx(), w, h, mode, quality, density: quality === 'low' ? 0.45 : quality === 'medium' ? 0.7 : 1, rand: rng(7), input: { px: 0.3, py: -0.2, scroll: 0.5 } };
      const scene = def.create(c); scene.resize(w, h); let t = mode === 'still' ? 6 : 0;
      assert.doesNotThrow(() => { for (let i = 0; i < 40; i++) { scene.draw(t, 0.05); t += 0.05; } scene.resize(h, w); scene.draw(t, 0.05); }, `${def.id} ${mode} ${quality} ${w}x${h}`);
    }
  });
});

describe('shared depth kit', () => {
  test('figures draw in every pose and report where their hands are', () => {
    const c: EnvCtx = { ctx: stubCtx(), w: 800, h: 600, mode: 'full', quality: 'high', density: 1, rand: rng(3), input: { px: 0, py: 0, scroll: 0 } };
    for (const pose of [POSES.stand, POSES.walk(0.3), POSES.sit, POSES.wave(1), POSES.reach(0.7), POSES.type(2)]) { const f = figure(c, { x: 100, y: 500, col: [62, 230, 244], pose }); assert.ok(Number.isFinite(f.hand[0]) && Number.isFinite(f.hand[1]) && f.head[1] < 500); }
    assert.doesNotThrow(() => { layer(c, 0.5, () => undefined); solid(c, () => undefined); floor(c, 400, [1, 2, 3]); lightCone(c, 10, 10, 1, 0.5, 200, [1, 2, 3], 0.2); haze(c, 3, [1, 2, 3]); vignette(c); });
  });
  test('a facing-left figure mirrors the facing-right one', () => {
    const mk = (flip: boolean) => { const c: EnvCtx = { ctx: stubCtx(), w: 800, h: 600, mode: 'full', quality: 'high', density: 1, rand: rng(3), input: { px: 0, py: 0, scroll: 0 } }; return figure(c, { x: 400, y: 500, col: [1, 2, 3], pose: POSES.reach(1), flip }); };
    const r = mk(false), l = mk(true); assert.ok(Math.abs((r.hand[0] - 400) + (l.hand[0] - 400)) < 0.001);
  });
});

describe('every destination is accounted for', () => {
  test('each Universe and each identity gets its own scene', () => {
    for (const u of UNIVERSES) assert.equal(envResolve('universe', `/universes/${u.id}`).env, `universe-${u.id}`);
    for (const a of Object.keys(SPACE_DESIGN)) assert.equal(envResolve('space', `/spaces/${a}`).env, `space-${a}`);
  });
  test('a section without its own scene is reported as inheriting, never as exact', () => {
    const r = envResolve('space', '/spaces/graduate', { view: 'tools' }); assert.equal(r.env, 'space-graduate'); assert.equal(r.exact, false);
    assert.equal(envResolve('space', '/spaces/graduate').exact, true);
  });
  test('the shell routes are all known to the registry (nothing is silently omitted)', () => {
    const shell = ROUTES.filter((r) => !r.public && !r.always && !r.eligibility && r.id !== 'onboarding'); assert.ok(shell.length >= 40);
    for (const r of shell) { const x = envResolve(r.id, r.path.replace(/:archetype/, 'graduate').replace(/:[a-z]+/g, 'freeconnect')); assert.ok(x.env === null || ENV_META[x.env], `${r.id} resolves to an undescribed scene`); }
  });
});

describe('versioning and rollback', () => {
  test('a redesigned scene is switched on by one line and removed by deleting it', () => {
    assert.equal(resolveVersion('universe-freelearn'), 'universe-freelearn');
    ENV_ACTIVE['universe-freelearn'] = 'universe-freelearn@v2';
    try { assert.equal(resolveVersion('universe-freelearn'), 'universe-freelearn@v2'); assert.equal(resolveVersion('universe-freelearn', true), 'universe-freelearn'); assert.equal(resolveVersion('universe-freeplay'), 'universe-freeplay'); }
    finally { delete ENV_ACTIVE['universe-freelearn']; }
    assert.equal(resolveVersion('universe-freelearn'), 'universe-freelearn');
  });
});

describe('phase V2 core pages', () => {
  const core: [string, string][] = [['home', 'dashboard'], ['feed', 'feed'], ['explore', 'explore'], ['learn', 'learn'], ['opportunities', 'opportunities'], ['mentors', 'mentors'], ['events', 'events'], ['identities', 'identities']];
  test('each core page resolves to its own scene, and no two share one', () => { const ids = core.map(([r, e]) => { assert.equal(envFor(r), e); return e; }); assert.equal(new Set(ids).size, ids.length); });
  test('the redesigned profile is switched on and the earlier scene is still registered for rollback', () => { assert.equal(resolveVersion('profile'), 'profile@v2'); assert.equal(resolveVersion('profile', true), 'profile'); const ids = ALL.map((e) => e.id); assert.ok(ids.includes('profile') && ids.includes('profile@v2')); });
  test('every core scene is marked designed', () => { for (const id of ['dashboard', 'feed', 'explore', 'learn', 'opportunities', 'mentors', 'events', 'identities', 'profile']) assert.equal(ENV_META[id]?.status, 'designed', id); });
});
