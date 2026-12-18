import type { UserProgressState } from '../types';
import { createEmptyProgress, sanitizeImportedProgress } from './catalog';

const PROGRESS_STORAGE_KEY = 'stackrecall.progress.v1';
export const COLOR_SCHEME_STORAGE_KEY = 'stackrecall.color-scheme';

export function loadProgress(): UserProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = sanitizeImportedProgress(JSON.parse(raw));
    return parsed ?? createEmptyProgress();
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(state: UserProgressState): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or privacy mode; keep running smoothly in memory
  }
}

export type ColorSchemeOverride = 'light' | 'dark' | null;

export function getStoredColorScheme(): ColorSchemeOverride {
  try {
    const val = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

export function getSystemColorScheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyColorSchemeMeta(override: ColorSchemeOverride): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = override ?? 'light dark';
  }
}

/**
 * Two-state toggle rule per modern-web-guidance `dark-mode-toggle`:
 * Target = opposite of currently rendered scheme.
 * If target matches current system preference, remove stored override so it follows system again.
 */
export function toggleTwoStateColorScheme(): ColorSchemeOverride {
  const stored = getStoredColorScheme();
  const system = getSystemColorScheme();
  const rendered = stored ?? system;
  const target: 'light' | 'dark' = rendered === 'dark' ? 'light' : 'dark';
  const nextStored: ColorSchemeOverride = target === system ? null : target;

  try {
    if (nextStored === null) {
      localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    } else {
      localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, nextStored);
    }
  } catch {
    // Continue applying in DOM even if persistence is blocked
  }

  applyColorSchemeMeta(nextStored);
  return nextStored;
}

export function setExplicitColorScheme(pref: 'system' | 'light' | 'dark'): ColorSchemeOverride {
  const nextStored: ColorSchemeOverride = pref === 'system' ? null : pref;
  try {
    if (nextStored === null) {
      localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    } else {
      localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, nextStored);
    }
  } catch {
    // Continue applying in DOM even if persistence is blocked
  }

  applyColorSchemeMeta(nextStored);
  return nextStored;
}
