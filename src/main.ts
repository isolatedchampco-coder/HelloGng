import './styles.css';
import { BUILTIN_TOOLS, CATEGORIES } from './data';
import type { CategoryId, MasteryStatus, ToolEntry, UserProgressState } from './types';
import {
  createEmptyProgress,
  getAllTools,
  sanitizeImportedProgress,
  type ExploreFilter,
} from './logic/catalog';
import {
  applyColorSchemeMeta,
  COLOR_SCHEME_STORAGE_KEY,
  getStoredColorScheme,
  getSystemColorScheme,
  loadProgress,
  saveProgress,
  setExplicitColorScheme,
  toggleTwoStateColorScheme,
} from './logic/storage';
import { announce, clearChildren, el, setupModalDialog } from './ui/dom';
import {
  FlashcardsController,
  QuizController,
  renderCategoryPills,
  renderComparisonView,
  renderExploreGrid,
  renderStatsBar,
  renderToolModal,
  type AppCallbacks,
} from './ui/views';

type ViewId = 'explore' | 'flashcards' | 'quiz' | 'compare';

let progress: UserProgressState = loadProgress();
let activeView: ViewId = 'explore';
const filter: ExploreFilter = {
  query: '',
  category: 'all',
  status: 'all',
  tier: 'all',
};

// Elements
const statsBar = document.getElementById('stats-bar')!;
const searchInput = document.getElementById('search-input') as HTMLInputElement;
const masteryFilter = document.getElementById('mastery-filter') as HTMLSelectElement;
const tierFilter = document.getElementById('tier-filter') as HTMLSelectElement;
const categoryPills = document.getElementById('category-pills')!;
const resultsCount = document.getElementById('results-count')!;
const toolsGrid = document.getElementById('tools-grid')!;

const toolDialog = document.getElementById('tool-dialog') as HTMLDialogElement;
const addToolDialog = document.getElementById('add-tool-dialog') as HTMLDialogElement;
const settingsDialog = document.getElementById('settings-dialog') as HTMLDialogElement;

const fcCategory = document.getElementById('fc-category') as HTMLSelectElement;
const fcScope = document.getElementById('fc-scope') as HTMLSelectElement;
const fcCounter = document.getElementById('fc-counter')!;
const fcStage = document.getElementById('flashcard-stage')!;

const quizCategory = document.getElementById('quiz-category') as HTMLSelectElement;
const quizScoreMeta = document.getElementById('quiz-score-meta')!;
const quizStage = document.getElementById('quiz-stage')!;

const comparePresets = document.getElementById('compare-presets')!;
const compareA = document.getElementById('compare-a') as HTMLSelectElement;
const compareB = document.getElementById('compare-b') as HTMLSelectElement;
const compareTableWrap = document.getElementById('compare-table-wrap')!;

setupModalDialog(toolDialog);
setupModalDialog(addToolDialog);
setupModalDialog(settingsDialog);

function getTools(): ToolEntry[] {
  return getAllTools(BUILTIN_TOOLS, progress.customTools);
}

function populateCategorySelect(select: HTMLSelectElement, includeAll = true): void {
  clearChildren(select);
  if (includeAll) {
    select.append(el('option', { value: 'all' }, 'All Domains'));
  }
  for (const cat of CATEGORIES) {
    select.append(el('option', { value: cat.id }, cat.label));
  }
}

populateCategorySelect(fcCategory, true);
populateCategorySelect(quizCategory, true);
populateCategorySelect(document.getElementById('custom-category') as HTMLSelectElement, false);

const callbacks: AppCallbacks = {
  getTools,
  getProgress: () => progress,
  setMastery: (toolId: string, status: MasteryStatus) => {
    progress.mastery[toolId] = status;
    saveProgress(progress);
    refreshChrome();
  },
  toggleBookmark: (toolId: string) => {
    const idx = progress.bookmarks.indexOf(toolId);
    if (idx >= 0) progress.bookmarks.splice(idx, 1);
    else progress.bookmarks.push(toolId);
    saveProgress(progress);
    refreshChrome();
  },
  saveNote: (toolId: string, note: string) => {
    if (note.trim()) progress.notes[toolId] = note;
    else delete progress.notes[toolId];
    saveProgress(progress);
  },
  deleteCustomTool: (toolId: string) => {
    progress.customTools = progress.customTools.filter((t) => t.id !== toolId);
    delete progress.mastery[toolId];
    delete progress.notes[toolId];
    progress.bookmarks = progress.bookmarks.filter((id) => id !== toolId);
    saveProgress(progress);
    refreshAll();
    announce('Custom tool deleted');
  },
  recordQuizAnswer: (correct: boolean) => {
    progress.quizStats.answered++;
    if (correct) {
      progress.quizStats.correct++;
      progress.quizStats.streak++;
      progress.quizStats.bestStreak = Math.max(progress.quizStats.bestStreak, progress.quizStats.streak);
    } else {
      progress.quizStats.streak = 0;
    }
    saveProgress(progress);
    renderStatsBar(statsBar, getTools(), progress);
  },
  incrementFlashcardCount: () => {
    progress.flashcardReviewed++;
    saveProgress(progress);
  },
  openToolModal: (toolId: string) => {
    const tool = getTools().find((t) => t.id === toolId);
    if (!tool) return;
    renderToolModal(toolDialog, tool, callbacks);
    if (!toolDialog.open) toolDialog.showModal();
  },
  compareTools: (toolAId: string, toolBId: string) => {
    switchView('compare');
    compareA.value = toolAId;
    compareB.value = toolBId;
    compareA.dispatchEvent(new Event('change'));
  },
};

const flashcardsCtrl = new FlashcardsController(fcStage, fcCounter, fcCategory, fcScope, callbacks);
const quizCtrl = new QuizController(quizStage, quizScoreMeta, quizCategory, callbacks);

function resetFilters(): void {
  filter.query = '';
  filter.category = 'all';
  filter.status = 'all';
  filter.tier = 'all';
  searchInput.value = '';
  masteryFilter.value = 'all';
  tierFilter.value = 'all';
  refreshExplore();
}

function refreshChrome(): void {
  const tools = getTools();
  renderStatsBar(statsBar, tools, progress);
  if (activeView === 'explore') {
    refreshExplore();
  }
}

function refreshExplore(): void {
  const tools = getTools();
  renderCategoryPills(categoryPills, tools, filter.category, (cat) => {
    filter.category = cat;
    refreshExplore();
  });
  renderExploreGrid(toolsGrid, resultsCount, filter, callbacks, resetFilters);
}

function refreshAll(): void {
  const tools = getTools();
  renderStatsBar(statsBar, tools, progress);
  refreshExplore();
  flashcardsCtrl.rebuild();
  quizCtrl.startNewRound();
  renderComparisonView(comparePresets, compareA, compareB, compareTableWrap, tools);
}

function switchView(view: ViewId): void {
  activeView = view;
  const views: ViewId[] = ['explore', 'flashcards', 'quiz', 'compare'];
  for (const v of views) {
    const sec = document.getElementById(`view-${v}`)!;
    sec.hidden = v !== view;
  }

  document.querySelectorAll<HTMLButtonElement>('.nav-tab').forEach((btn) => {
    if (btn.dataset.view === view) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  if (view === 'explore') refreshExplore();
  else if (view === 'flashcards') flashcardsCtrl.rebuild();
  else if (view === 'compare') renderComparisonView(comparePresets, compareA, compareB, compareTableWrap, getTools());
}

// Nav handlers
document.querySelectorAll<HTMLButtonElement>('.nav-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    switchView(btn.dataset.view as ViewId);
  });
});

document.querySelector('.brand-link')?.addEventListener('click', (e) => {
  e.preventDefault();
  switchView('explore');
});

// Explore filter listeners
searchInput.addEventListener('input', () => {
  filter.query = searchInput.value;
  refreshExplore();
});

masteryFilter.addEventListener('change', () => {
  filter.status = masteryFilter.value as ExploreFilter['status'];
  refreshExplore();
});

tierFilter.addEventListener('change', () => {
  filter.tier = tierFilter.value as ExploreFilter['tier'];
  refreshExplore();
});

document.getElementById('btn-reset-filters')?.addEventListener('click', resetFilters);
document.getElementById('filter-form')?.addEventListener('submit', (e) => e.preventDefault());

// Flashcards & Quiz listeners
fcCategory.addEventListener('change', () => flashcardsCtrl.rebuild());
fcScope.addEventListener('change', () => flashcardsCtrl.rebuild());
quizCategory.addEventListener('change', () => quizCtrl.startNewRound());
document.getElementById('btn-new-quiz-round')?.addEventListener('click', () => quizCtrl.startNewRound());

// Theme toggle + settings three-state sync
function syncSettingsThemeUI(): void {
  const stored = getStoredColorScheme();
  const sys = getSystemColorScheme();
  const sysLabel = document.getElementById('system-theme-label');
  if (sysLabel) sysLabel.textContent = `System (Currently ${sys})`;

  const targetVal = stored ?? 'system';
  const radio = document.querySelector<HTMLInputElement>(`input[name="themePref"][value="${targetVal}"]`);
  if (radio) radio.checked = true;
}

document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
  toggleTwoStateColorScheme();
  syncSettingsThemeUI();
  announce('Color theme toggled');
});

document.querySelectorAll<HTMLInputElement>('input[name="themePref"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    setExplicitColorScheme(radio.value as 'system' | 'light' | 'dark');
  });
});

window.addEventListener('storage', (e) => {
  if (e.key === COLOR_SCHEME_STORAGE_KEY) {
    applyColorSchemeMeta(getStoredColorScheme());
    syncSettingsThemeUI();
  }
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  syncSettingsThemeUI();
});

// Add Custom Tool Modal
document.getElementById('btn-open-add-tool')?.addEventListener('click', () => {
  addToolDialog.showModal();
});
document.getElementById('btn-cancel-add-tool')?.addEventListener('click', () => {
  addToolDialog.close();
});

document.getElementById('add-tool-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement;
  const fd = new FormData(form);
  const name = String(fd.get('name') ?? '').trim();
  const category = String(fd.get('category') ?? 'databases') as CategoryId;
  const tagline = String(fd.get('tagline') ?? '').trim();
  const mentalModel = String(fd.get('mentalModel') ?? '').trim();
  if (!name || !tagline || !mentalModel) return;

  const lines = (key: string) =>
    String(fd.get(key) ?? '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const fcQ = String(fd.get('fcQuestion') ?? '').trim();
  const fcA = String(fd.get('fcAnswer') ?? '').trim();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const customTool: ToolEntry = {
    id: `custom-${slug}-${Date.now().toString(36)}`,
    name,
    category,
    tagline,
    tier: 'Specialized',
    officialUrl: '',
    tags: [category, 'custom'],
    mentalModel,
    architectureSummary: 'Custom user-authored stack note.',
    scalingModel: 'Defined in custom notes.',
    whenToUse: lines('whenToUse').length ? lines('whenToUse') : ['Documented in your personal revision stack.'],
    gotchas: lines('gotchas').length ? lines('gotchas') : ['Add key pitfalls in Personal Revision Notes.'],
    keyPrimitives: ['Custom Entry'],
    cheatSheetTitle: `${name} Quick Reference`,
    cheatSheetLang: 'text',
    cheatSheet: String(fd.get('cheatSheet') ?? '').trim() || `# Add your ${name} snippets here`,
    alternatives: [],
    flashcards: [
      {
        question: fcQ || `Explain the core mental model of ${name}.`,
        answer: fcA || mentalModel,
        hint: tagline,
      },
    ],
    quiz: {
      scenario: `Which statement best describes ${name}?`,
      options: [tagline, 'A legacy CSS-only layout grid', 'An unindexed flat CSV file', 'A hardware BIOS interrupt'],
      correctIndex: 0,
      explanation: mentalModel,
    },
    isCustom: true,
  };

  progress.customTools.unshift(customTool);
  saveProgress(progress);
  form.reset();
  addToolDialog.close();
  refreshAll();
  announce(`${name} added to your revision catalog`);
});

// Settings & Backup Modal
document.getElementById('btn-open-settings')?.addEventListener('click', () => {
  syncSettingsThemeUI();
  settingsDialog.showModal();
});

document.getElementById('btn-export-json')?.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `stackrecall-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  announce('Revision progress exported to JSON');
});

document.getElementById('input-import-json')?.addEventListener('change', async (e) => {
  const input = e.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = sanitizeImportedProgress(JSON.parse(text));
    if (!parsed) {
      announce('Invalid backup JSON file');
      return;
    }
    progress = parsed;
    saveProgress(progress);
    refreshAll();
    settingsDialog.close();
    announce('Revision progress imported successfully');
  } catch {
    announce('Could not read JSON backup file');
  } finally {
    input.value = '';
  }
});

document.getElementById('btn-reset-progress')?.addEventListener('click', () => {
  progress = createEmptyProgress();
  saveProgress(progress);
  refreshAll();
  settingsDialog.close();
  announce('Revision progress reset');
});

// Keyboard shortcuts (/ for search, Space to flip flashcard when safe)
document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null;
  const isEditing =
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable);

  if (e.key === '/' && !isEditing && !toolDialog.open && !addToolDialog.open && !settingsDialog.open) {
    e.preventDefault();
    if (activeView !== 'explore') switchView('explore');
    searchInput.focus();
  } else if (
    e.code === 'Space' &&
    activeView === 'flashcards' &&
    !isEditing &&
    !toolDialog.open &&
    !addToolDialog.open &&
    !settingsDialog.open &&
    target?.tagName !== 'BUTTON'
  ) {
    e.preventDefault();
    flashcardsCtrl.flip();
  }
});

// Initial Boot
syncSettingsThemeUI();
refreshAll();
