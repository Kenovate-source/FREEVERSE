// Visual verification matrix (directive 12.5). Opens every destination in docs/visual-inventory.json as a signed-in founder, in the chosen
// conditions, and records: scene present, visibly moving, heading in view, no sideways overflow, no console errors. Saves one screenshot each.
// Usage: BASE=http://127.0.0.1:5199 PHASE=V1 CONDS=full,less,off,no-webgl node scripts/visual-matrix.mjs   (server: FOUNDER_EMAIL=tolu@example.test, fresh DB)
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const BASE = process.env.BASE || 'http://127.0.0.1:5199'; const PHASE = process.env.PHASE || 'V1'; const CONDS = (process.env.CONDS || 'full').split(','); const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const OUT = `screenshots/${PHASE}/matrix`; mkdirSync(OUT, { recursive: true });
const inv = JSON.parse(readFileSync('docs/visual-inventory.json', 'utf8'));
const rows = inv.rows.filter((r) => r.status !== 'exempt' && !/sample/.test(r.path) && (!ONLY || ONLY.test(r.key)));
const skipped = inv.rows.filter((r) => /sample/.test(r.path)).map((r) => r.key);
const SIZES = { desktop: { width: 1366, height: 900 }, phone: { width: 390, height: 844 } };
const hash = (b) => createHash('sha1').update(b).digest('hex').slice(0, 10);
const E = { full: 'full', less: 'reduced', off: 'off', 'no-webgl': 'full', 'os-reduce': 'auto' };
async function signUp(page) {
  await page.goto(BASE + '/#/signup'); await page.getByLabel('Email').fill('tolu@example.test'); await page.getByLabel('Password', { exact: true }).fill('correct horse 12'); await page.getByLabel('Confirm password').fill('correct horse 12');
  await page.getByLabel(/I’m an adult/).check(); await page.getByRole('button', { name: 'Create account' }).click(); await page.waitForURL(/eligibility/);
  await page.getByLabel('Month').selectOption('6'); await page.getByLabel('Day').selectOption('15'); await page.getByLabel('Year').selectOption(String(new Date().getFullYear() - 30)); await page.getByLabel(/accept the/).check(); await page.getByLabel(/date I entered/).check(); await page.getByRole('button', { name: 'Continue' }).click(); await page.waitForURL(/onboarding/);
  await page.getByRole('button', { name: 'Skip setup for now' }).click(); await page.waitForURL(/#\/home/);
  await page.evaluate(async () => { for (const a of ['graduate', 'creator', 'developer', 'student', 'researcher', 'gamer', 'professional', 'entrepreneur', 'teacher', 'mentor', 'employer', 'investor', 'organization', 'volunteer', 'community_leader']) await fetch('/api/identities', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + localStorage.getItem('fv.session') }, body: JSON.stringify({ archetype: a, primary: a === 'graduate' }) }); });
}
async function signIn(page) { await page.goto(BASE + '/#/signin'); await page.getByLabel('Email').fill('tolu@example.test'); await page.getByLabel('Password', { exact: true }).fill('correct horse 12'); await page.getByRole('button', { name: /Sign in/ }).click(); await page.waitForURL(/#\/home/); }
const browser = await chromium.launch(); const out = []; let first = true;
for (const cond of CONDS) for (const [size, vp] of Object.entries(SIZES)) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, ...(cond === 'os-reduce' ? { reducedMotion: 'reduce' } : {}) });
  if (cond === 'no-webgl') await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/i.test(String(t)) ? null : g.call(this, t, ...r); }; });
  const page = await ctx.newPage(); if (first) { await signUp(page); first = false; } else await signIn(page);
  await page.goto(BASE + '/#/settings/accessibility'); const sel = page.getByLabel('Decorative motion'); await sel.waitFor({ timeout: 8000 }); await sel.selectOption(E[cond]); await page.waitForTimeout(400);
  for (const r of rows) {
    const errs = []; const onE = (e) => errs.push(e.message); const onM = (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }; page.on('pageerror', onE); page.on('console', onM);
    const t0 = Date.now(); await page.goto(BASE + '/#' + r.path); let ok = true; try { await page.locator('.env-page').first().waitFor({ timeout: 10000 }); } catch { ok = false; }
    await page.waitForTimeout(1200);
    const info = ok ? await page.evaluate(() => { const d = document.documentElement; const c = document.querySelector('canvas.env-backdrop'); const h = document.querySelector('main h1, h1'); const b = h?.getBoundingClientRect();
      return { canvasEnv: c?.getAttribute('data-env-canvas') ?? null, canvasMode: c?.getAttribute('data-env-mode') ?? null, overflow: d.scrollWidth > innerWidth + 1, h1: h ? (h.textContent || '').trim().slice(0, 40) : null, h1Visible: !!b && b.bottom > 0 && b.top < innerHeight, anim: document.getAnimations().filter((a) => a.playState === 'running').length }; }) : {};
    const a = hash(await page.screenshot()); await page.waitForTimeout(700); const shot = await page.screenshot({ path: cond === 'full' ? `${OUT}/${r.key.replace(/[^a-z0-9]+/gi, '_')}-${size}.png` : undefined }); const moving = a !== hash(shot);
    page.off('pageerror', onE); page.off('console', onM);
    out.push({ key: r.key, kind: r.kind, path: r.path, cond, size, loaded: ok, ms: Date.now() - t0, moving, ...info, errors: errs.length, shot: hash(shot) });
  }
  await ctx.close();
}
await browser.close();
const full = out.filter((r) => r.cond === 'full' && r.size === 'desktop');
const summary = { phase: PHASE, when: new Date().toISOString(), destinations: rows.length, skippedDynamic: skipped,
  fullDesktop: { withScene: full.filter((r) => r.canvasEnv).length, moving: full.filter((r) => r.moving).length, overflow: out.filter((r) => r.overflow).length, headingHidden: out.filter((r) => r.h1 && !r.h1Visible).length, errors: out.reduce((n, r) => n + r.errors, 0), notLoaded: out.filter((r) => !r.loaded).map((r) => `${r.key}/${r.cond}/${r.size}`) },
  offMoving: out.filter((r) => r.cond === 'off' && r.moving).map((r) => `${r.key}/${r.size}`) };
writeFileSync(`docs/visual-matrix-${PHASE}.json`, JSON.stringify({ summary, rows: out }, null, 1));
let md = `# Visual verification matrix, ${PHASE}\n\nConditions: ${CONDS.join(', ')}. ${rows.length} destinations opened as a signed-in founder on desktop (1366×900) and phone (390×844). Dynamic pages that need existing records (${skipped.length}) are listed in the JSON, not opened.\n\n| Destination | Scene (Full, desktop) | Moving | Phone overflow | Heading in view | Console errors |\n|---|---|---|---|---|---|\n`;
for (const r of rows) { const d = out.find((x) => x.key === r.key && x.cond === CONDS[0] && x.size === 'desktop'); const p = out.find((x) => x.key === r.key && x.cond === CONDS[0] && x.size === 'phone'); if (!d || !p) continue; md += `| ${r.key} | ${d.canvasEnv ?? '—'} | ${d.moving ? 'yes' : 'no'} | ${p.overflow ? 'YES' : 'no'} | ${d.h1Visible || !d.h1 ? 'yes' : 'NO'} | ${d.errors + p.errors} |\n`; }
writeFileSync(`docs/VISUAL_MATRIX_${PHASE}.md`, md); console.log(JSON.stringify(summary, null, 1));
