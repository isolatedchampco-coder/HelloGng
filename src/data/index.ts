import { DATABASE_TOOLS } from './tools-databases.ts';
import { API_TOOLS } from './tools-apis.ts';
import { HOSTING_TOOLS } from './tools-hosting.ts';
import { INFRA_TOOLS } from './tools-infra.ts';
import { DEVOPS_SECURITY_MESSAGING_TOOLS } from './tools-devops.ts';
import { RUNTIME_AI_TOOLS } from './tools-runtime-ai.ts';
import { EXTRA_TOOLS } from './tools-extra.ts';
import { CATEGORIES, COMPARISON_PRESETS } from './categories.ts';
import type { ToolEntry } from '../types';

export const BUILTIN_TOOLS: ToolEntry[] = [
  ...DATABASE_TOOLS,
  ...API_TOOLS,
  ...HOSTING_TOOLS,
  ...INFRA_TOOLS,
  ...DEVOPS_SECURITY_MESSAGING_TOOLS,
  ...RUNTIME_AI_TOOLS,
  ...EXTRA_TOOLS,
];

export { CATEGORIES, COMPARISON_PRESETS };
