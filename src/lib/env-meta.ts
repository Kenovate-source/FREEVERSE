// Pure data about every environment: what it is meant to communicate, how it moves, what it does with reduced motion, and its quality status.
// No browser code here, so tests and the inventory script can read it. The scenes themselves live in src/environments/envs.
//
// STATUS
//   designed : purpose-built for its destination, visually verified on desktop and phone in Full, Less and Off (the V-phase standard)
//   legacy   : an earlier scene whose concept is kept but must be expanded to the V-phase standard
//   generic  : flagged as generic (nodes, lines, bubbles, particles); must be replaced, not just resized
export type EnvStatus = 'designed' | 'legacy' | 'generic';
export interface EnvMeta {
  concept: string;
  /** The motion language in one line. */
  motion: string;
  /** Brand colours used (names from the kit palette). */
  palette: string[];
  status: EnvStatus;
}
/** Reduced-motion and phone/low-power behaviour is the same contract for every scene and is enforced by the central engine (see docs/PHASEV1_REPORT.md):
 *  Less = calm mode (about a third of the speed, 70% density, 12 fps); Off = nothing mounts; OS reduce = never Full; low quality = 45% density, 18 fps, DPR 1;
 *  a focus zone (typing, a game) stills the scene; an off-screen or hidden-tab scene stops drawing. */
export const ENV_META: Record<string, EnvMeta> = {
  messages: { concept: 'Signal network between conversations', motion: 'pulses travel between neighbours', palette: ['cyan', 'violet'], status: 'legacy' },
  calls: { concept: 'Live connection lifecycle (demonstration)', motion: 'ring, connect, speak', palette: ['green', 'cyan'], status: 'legacy' },
  profile: { concept: 'A personal room: a plain silhouette with turning achievements, skill arcs, milestone stones, friends and interests', motion: 'ring of medals turns, skills breathe, marker steps along milestones', palette: ['violet', 'gold'], status: 'designed' }, // V2 redesign is registered as 'profile@v2'; the earlier scene stays in the registry as 'profile' for rollback (?envv=legacy)
  communities: { concept: 'Groups and bridges', motion: 'members cluster, bridges pulse', palette: ['green', 'blue'], status: 'legacy' },
  notifications: { concept: 'Signal receiver', motion: 'incoming signals settle', palette: ['amber', 'cyan'], status: 'legacy' },
  saved: { concept: 'Archive shelves', motion: 'items slide into place', palette: ['gold', 'steel'], status: 'legacy' },
  settings: { concept: 'Control surfaces at changing levels', motion: 'layers shift level', palette: ['steel', 'blue'], status: 'legacy' },
  posts: { concept: 'Publishing', motion: 'pages emit and circulate', palette: ['pink', 'blue'], status: 'legacy' },
  council: { concept: 'Nine specialists coordinating around the Founder', motion: 'findings travel to a decision ring', palette: ['gold', 'violet'], status: 'legacy' },
  nova: { concept: 'Breathing orb', motion: 'slow breathing', palette: ['violet', 'cyan'], status: 'legacy' },
  'founder-ai': { concept: 'Bounded autonomy: proposals wait at an approval ring', motion: 'inward travel, hold, approve', palette: ['amber', 'green', 'gold'], status: 'legacy' },
};
// PHASE V2: core pages. Status stays 'legacy' until each scene has been opened on the real route and checked on desktop and phone (see docs/PHASEV2_REPORT.md).
ENV_META.dashboard = { concept: 'Personal ecosystem: Universe districts on a lit table, pathways to the citizen at the core', motion: 'towers breathe, signals travel both ways, ripples leave the core', palette: ['blue', 'gold', 'cyan'], status: 'designed' };
ENV_META.feed = { concept: 'Publishing: posts, polls, pictures and replies drifting through lanes, reactions blooming', motion: 'cards rise at different depths, polls fill, hearts bloom', palette: ['pink', 'cyan', 'amber'], status: 'designed' };
ENV_META.explore = { concept: 'Discovery landscape: ridges, a trail, beacons that open new paths to places', motion: 'traveller walks, beacons light, branch paths open', palette: ['violet', 'gold', 'cyan'], status: 'designed' };
ENV_META.learn = { concept: 'Studying: learner at a desk, books, a board building a chart, a process and a curve', motion: 'ideas fly from books to the board, three acts, progress steps', palette: ['violet', 'amber', 'cyan'], status: 'designed' };
ENV_META.opportunities = { concept: 'Progression: discover, apply, outcome as three doors along a road', motion: 'walker pauses at each door, doors open to light, cards fall in', palette: ['cyan', 'amber', 'green', 'gold'], status: 'designed' };
ENV_META.mentors = { concept: 'Guidance: a mentor and a learner climb together and pass on a lantern; a circle learns round a lamp', motion: 'walk, stop, hand over, steps light up', palette: ['gold', 'cyan', 'amber'], status: 'designed' };
ENV_META.events = { concept: 'A conference: speaker on a lit stage, slides, audience, arrivals, countdown, sessions', motion: 'slides change, hands rise, people arrive, countdown ticks', palette: ['coral', 'amber', 'cyan'], status: 'designed' };
ENV_META.identities = { concept: 'Many selves: archways of different shapes and colours joined by ribbons; one person takes on each colour', motion: 'walker crosses the arches, colour blends, ribbons carry light', palette: ['cyan', 'violet', 'amber', 'green', 'pink'], status: 'designed' };
const SPACE: Record<string, [string, string]> = {
  student: ['Study desk', 'pages turn while a clock sweeps'], graduate: ['Career pathway staircase', 'a marker steps up toward a light'], researcher: ['Citation graph', 'a signal follows references'],
  creator: ['Studio', 'brush strokes draw, hold, fade'], gamer: ['Arena hex field', 'ripples of light'], professional: ['Working lanes', 'cards move left to right and settle'],
  entrepreneur: ['Venture path', 'a growth line sparks at stages'], developer: ['Workbench', 'glyph columns and a cursor'], teacher: ['Chalkboard', 'chalk arcs and rising ideas'],
  mentor: ['Mentoring pairs', 'a spark is handed on'], employer: ['Hiring funnel', 'candidates move down lanes'], investor: ['Portfolio orbits', 'planets with trails'],
  organization: ['Role tree', 'pulses along reporting lines'], volunteer: ['Impact map', 'ripples of help spread'], community_leader: ['Gathering circles', 'people take their places'],
};
for (const [id, [concept, motion]] of Object.entries(SPACE)) ENV_META[`space-${id}`] = { concept, motion, palette: ['by identity'], status: 'legacy' };
const UNI: Record<string, [string, string]> = {
  freeconnect: ['People linked by lines with message pulses', 'pulses along links'], freelearn: ['Constellation assembling', 'stars join, fade, restart'], freework: ['Opportunities meet mentors', 'two streams pair and glow'],
  freeai: ['Core with orbiting satellites', 'thought rings leave the core'], freeevents: ['Grid of days lighting up', 'days light in turn'], freebuild: ['Blocks building a wall', 'blocks drop and settle'],
  freemarket: ['Two clusters of stalls exchanging', 'exchanges both ways'], freeresearch: ['Scanning beam over a point field', 'beam sweeps'], freevolunteer: ['Seeds become sprouts', 'stems grow, field resets'],
  freehealth: ['Slow breathing circle', 'a ten second breath'], freefinance: ['Savings bars with a curve', 'bars step up, marker travels'], freemedia: ['Film strip with waveform', 'frames slide sideways'],
  freeentertainment: ['Two spotlights on a dark stage', 'lights sweep, sparks rise'], freelabs: ['Bubbles in a vessel', 'bubbles rise and combine'], freeplay: ['Pixel grid with a travelling cell', 'cell leaves a fading trail'],
};
for (const [id, [concept, motion]] of Object.entries(UNI)) ENV_META[`universe-${id}`] = { concept, motion, palette: ['by universe'], status: 'generic' };

export const ENV_STATUS: Record<string, EnvStatus> = Object.fromEntries(Object.entries(ENV_META).map(([k, v]) => [k, v.status]));
export const envMeta = (id: string): EnvMeta | undefined => ENV_META[id];

/** VERSIONING AND ROLLBACK. A redesigned scene is registered under `<id>@v2` (the old one stays in the registry untouched) and switched on here.
 *  Reverting one page or scene is deleting its line below; nothing else changes. `?envv=legacy` on any address shows the previous scene for comparison. */
export const ENV_ACTIVE: Record<string, string> = { profile: 'profile@v2' };
export const resolveVersion = (id: string, legacy = false): string => (legacy ? id : ENV_ACTIVE[id] ?? id);
