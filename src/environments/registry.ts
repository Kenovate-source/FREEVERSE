import type { EnvDef } from './types';
import { messages } from './envs/messages';
import { calls } from './envs/calls';
import { profile } from './envs/profile';
import { communities } from './envs/communities';
import { notifications } from './envs/notifications';
import { saved } from './envs/saved';
import { settings } from './envs/settings';
import { posts } from './envs/posts';
import { council } from './envs/council';
import { nova } from './envs/nova';
import { founderAi } from './envs/founder-ai';
import { SPACE_ENVS } from './envs/spaces';
import { UNIVERSE_ENVS } from './envs/universes';
import { CORE_ENVS } from './envs/core';

// The registry. A new page, section or Universe gets its own environment by adding a file here. Replaced scenes are kept (as `<id>` next to `<id>@v2`), see src/lib/env-meta.ts.
export const ALL: EnvDef[] = [messages, calls, profile, communities, notifications, saved, settings, posts, council, nova, founderAi, ...SPACE_ENVS, ...UNIVERSE_ENVS, ...CORE_ENVS];
