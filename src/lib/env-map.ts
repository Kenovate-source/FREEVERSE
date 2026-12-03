// Which page environment a route gets. Only routes with a designed environment are listed; the rest stay plain until they are designed.
// To give a page its own environment: add the file under src/environments/envs, register it in src/environments/index.ts, and map the route here.
const BY_ROUTE: Record<string, string> = {
  home: 'dashboard', feed: 'feed', explore: 'explore', learn: 'learn', 'learn-item': 'learn', opportunities: 'opportunities', opportunity: 'opportunities', mentors: 'mentors', events: 'events', identities: 'identities',
  messages: 'messages', conversation: 'messages',
  notifications: 'notifications', saved: 'saved',
  settings: 'settings', 'settings-section': 'settings',
  'profile-edit': 'profile', member: 'profile',
  communities: 'communities', community: 'communities',
  post: 'posts',
  council: 'council', 'council-agent': 'council',
  nova: 'nova', 'nova-chat': 'nova', journal: 'nova', goals: 'nova', habits: 'nova', 'ai-preferences': 'nova',
};
/** Section-level environments. A key is `<page>:<section or view>`; when a section has no scene of its own it uses the page's (and the inventory reports it as inherited). */
const BY_SECTION: Record<string, string> = {};
export interface EnvExtra { section?: string | undefined; view?: string | undefined }
export interface EnvResolved { env: string | null; /** true when the destination has a scene of its own; false when it borrows the page's or has none */ exact: boolean }
export function envResolve(routeId: string | null | undefined, path = '', extra: EnvExtra = {}): EnvResolved {
  const key = (k: string | undefined) => (k && routeId ? BY_SECTION[`${routeId === 'founder' ? 'founder-section' : routeId}:${k}`] : undefined);
  const own = path.startsWith('/founder/ai') ? key(extra.view) ?? key('ai') : key(extra.section) ?? key(extra.view);
  if (own) return { env: own, exact: true };
  if (path.startsWith('/soon/calls')) return { env: 'calls', exact: true };
  if (path === '/founder/ai' || path.startsWith('/founder/ai/')) return { env: 'founder-ai', exact: false };
  const uv = /^\/universes\/([a-z]+)/.exec(path); if (uv) return { env: `universe-${uv[1]}`, exact: true };
  const sp = /^\/spaces\/([a-z_]+)/.exec(path); if (sp) return { env: `space-${sp[1]}`, exact: !extra.view || extra.view === 'workspace' };
  const env = routeId ? BY_ROUTE[routeId] ?? null : null; return { env, exact: !!env && routeId !== 'settings-section' }; // a Settings section with no scene of its own only borrows the page's
}
export const envFor = (routeId: string | null | undefined, path = '', extra: EnvExtra = {}): string | null => envResolve(routeId, path, extra).env;
export { ENV_STATUS, envMeta } from './env-meta';
