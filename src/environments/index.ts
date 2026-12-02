import type { EnvDef, EnvironmentsApi } from './types';
import { resolveVersion } from '../lib/env-meta';
import { liveCount, mountEnvironment } from './engine';
import { ALL } from './registry';


/** `?envv=legacy` in the address shows the previous version of every scene, for side-by-side comparison. */
const wantsLegacy = () => /[?&]envv=legacy\b/.test(location.hash);
const byId = new Map(ALL.map((e) => [e.id, e]));
const api: EnvironmentsApi = {
  ids: ALL.map((e) => e.id),
  mount(canvas, id, o) { const d = byId.get(resolveVersion(id, wantsLegacy())); return d ? mountEnvironment(d, canvas, o) : null; },
  focusBehaviour: (id) => byId.get(resolveVersion(id, wantsLegacy()))?.focus ?? 'still',
  liveCount,
  version: 'environments-1',
};
window.FreeverseEnvironments = api;
export default api;
