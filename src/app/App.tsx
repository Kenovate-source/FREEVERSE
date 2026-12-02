import { useEffect, useState } from 'react';
import { matchRoute } from '../lib/routes';
import { guardRoute } from '../lib/guard';
import { navigate, usePath, useQuery } from '../lib/router';
import { useSession } from '../state/session';
import { Shell } from '../shell/Shell';
import { PAGES } from '../pages';
import { Loading, EmptyState, Button } from '../ui/kit';
import { Link } from '../lib/router';
import { MotionRouteSync } from '../motion/react';
import { recordVisit } from '../lib/visits';
import { EnvironmentBackdrop } from '../features/EnvironmentBackdrop';
import { envFor, ENV_STATUS } from '../lib/env-map';
import { resolveVersion } from '../lib/env-meta';
const resolveEnvId = (id: string) => resolveVersion(id).replace(/@v\d+$/, '');

export function App() {
  const { status, me, perms, configError, retryConnection } = useSession();
  const banner = configError ? <ConnectionBanner retry={retryConnection} /> : null;
  const path = usePath(); const query = useQuery();
  const match = matchRoute(path);
  const session = status === 'in' && me ? { status: me.status, onboarded: me.onboarding.completed, permissions: perms } : null;
  const g = status === 'loading' ? null : guardRoute(match, session);
  useEffect(() => { if (g?.kind === 'redirect') navigate(g.to, { replace: true }); }, [g]);
  useEffect(() => { if (match && status === 'in' && !match.route.public) recordVisit(path, match.route.title, !Object.keys(match.params).length); }, [path, status]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = match ? `${match.route.title} · FREEVERSE` : 'Not found · FREEVERSE'; }, [match]);

  if (status === 'loading' || !g || g.kind === 'redirect') return <div className="auth-wrap"><Loading rows={2} label="Starting FREEVERSE" /></div>;
  if (g.kind === 'notfound') return <Chrome signedIn={!!session && me?.status === 'active' && me.onboarding.completed}><NotFound /></Chrome>;
  const Page = PAGES[g.match.route.id];
  if (g.kind === 'forbidden') return <Chrome signedIn><EmptyState icon="lock" title="That area isn’t open to your account">This part of FREEVERSE needs a role that your account doesn’t hold. Nothing is wrong; you simply don’t have access here.<Link to="/home" className="btn btn-primary">Back to Home</Link></EmptyState></Chrome>;
  if (!Page) return <Chrome signedIn={!!session}><NotFound /></Chrome>;
  const el = <Page params={g.match.params} query={query} />;
  const sync = <MotionRouteSync routeId={g.match.route.id} path={path} />;
  if (g.match.route.public || g.match.route.id === 'eligibility' || g.match.route.id === 'onboarding') return <>{sync}{banner}{el}</>;
  const env = envFor(g.match.route.id, path, { section: g.match.params.section, view: query.get('view') ?? undefined });
  // A scene that meets the V-phase standard gets a clear stage above the content so the environment is actually seen (see .env-page[data-stage] in styles.css).
  const stage = env && ENV_STATUS[resolveEnvId(env)] === 'designed' ? '' : undefined;
  return <Shell backdrop={<EnvironmentBackdrop env={env} />}>{sync}{banner}<div className="env-page" data-env={g.match.route.section ?? 'default'} data-stage={stage} key={g.match.route.id}>{el}</div></Shell>;
}
function ConnectionBanner({ retry }: { retry: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return <div className="devbar conn-banner" role="alert">We couldn’t reach the FREEVERSE service, so sign-in and some features won’t work yet.{' '}
    <button type="button" className="link-btn" disabled={busy} onClick={() => { setBusy(true); void retry().finally(() => setBusy(false)); }}>{busy ? 'Checking…' : 'Try again'}</button></div>;
}
const Chrome = ({ children, signedIn }: { children: React.ReactNode; signedIn: boolean }) => (signedIn ? <Shell>{children}</Shell> : <div className="auth-wrap">{children}</div>);
function NotFound() {
  const path = usePath();
  return <EmptyState icon="compass" title="We couldn’t find that page" action={<span className="row-wrap"><Link to="/" className="btn btn-primary">Go to the start</Link><button type="button" className="btn btn-ghost" onClick={() => window.history.back()}>Go back</button></span>}>The link may be old or mistyped. Nothing was lost. <span className="faint">Address: <code>{path || '/'}</code></span></EmptyState>;
}
export { Button };
