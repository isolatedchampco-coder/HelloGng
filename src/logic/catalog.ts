import type {
  CategoryId,
  FlashcardItem,
  MasteryStatus,
  ToolEntry,
  ToolTier,
  UserProgressState,
} from '../types';

export interface ExploreFilter {
  query: string;
  category: CategoryId | 'all';
  status: MasteryStatus | 'all' | 'bookmarked';
  tier: ToolTier | 'all';
}

export interface DeckCard {
  toolId: string;
  toolName: string;
  category: CategoryId;
  card: FlashcardItem;
  status: MasteryStatus;
}

export interface QuizItem {
  toolId: string;
  toolName: string;
  category: CategoryId;
  scenario: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export function getAllTools(builtins: ToolEntry[], customTools: ToolEntry[]): ToolEntry[] {
  return [...customTools, ...builtins];
}

export function getToolStatus(progress: UserProgressState, toolId: string): MasteryStatus {
  return progress.mastery[toolId] ?? 'unseen';
}

export function filterTools(
  tools: ToolEntry[],
  progress: UserProgressState,
  filter: ExploreFilter
): ToolEntry[] {
  const q = filter.query.trim().toLowerCase();

  return tools.filter((tool) => {
    if (filter.category !== 'all' && tool.category !== filter.category) return false;
    if (filter.tier !== 'all' && tool.tier !== filter.tier) return false;

    const status = getToolStatus(progress, tool.id);
    if (filter.status === 'bookmarked') {
      if (!progress.bookmarks.includes(tool.id)) return false;
    } else if (filter.status !== 'all' && status !== filter.status) {
      return false;
    }

    if (!q) return true;

    const haystack = [
      tool.name,
      tool.tagline,
      tool.mentalModel,
      ...tool.tags,
      ...tool.keyPrimitives,
      ...tool.gotchas,
      tool.cheatSheet,
      progress.notes[tool.id] ?? '',
    ]
      .join(' ')
      .toLowerCase();

    return q.split(/\s+/).every((token) => haystack.includes(token));
  });
}

const DECK_PRIORITY: Record<MasteryStatus, number> = {
  review: 0,
  unseen: 1,
  learning: 2,
  mastered: 3,
};

export function buildFlashcardDeck(
  tools: ToolEntry[],
  progress: UserProgressState,
  category: CategoryId | 'all',
  scope: 'due' | 'bookmarked' | 'all'
): DeckCard[] {
  const cards: DeckCard[] = [];

  for (const tool of tools) {
    if (category !== 'all' && tool.category !== category) continue;
    const status = getToolStatus(progress, tool.id);
    const isBookmarked = progress.bookmarks.includes(tool.id);

    if (scope === 'bookmarked' && !isBookmarked) continue;
    if (scope === 'due' && status === 'mastered') continue;

    for (const card of tool.flashcards) {
      cards.push({
        toolId: tool.id,
        toolName: tool.name,
        category: tool.category,
        card,
        status,
      });
    }
  }

  if (scope === 'due' && cards.length === 0) {
    // Graceful fallback if everything is mastered: return all in category
    return buildFlashcardDeck(tools, progress, category, 'all');
  }

  return cards.sort((a, b) => DECK_PRIORITY[a.status] - DECK_PRIORITY[b.status]);
}

export function buildQuizRound(
  tools: ToolEntry[],
  category: CategoryId | 'all',
  limit = 10,
  rng: () => number = Math.random
): QuizItem[] {
  const pool = tools
    .filter((t) => category === 'all' || t.category === category)
    .map((t) => ({
      toolId: t.id,
      toolName: t.name,
      category: t.category,
      scenario: t.quiz.scenario,
      options: t.quiz.options,
      correctIndex: t.quiz.correctIndex,
      explanation: t.quiz.explanation,
    }));

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, Math.min(limit, pool.length));
}

export function computeSummaryStats(tools: ToolEntry[], progress: UserProgressState) {
  let mastered = 0;
  let learning = 0;
  let review = 0;
  let unseen = 0;

  for (const t of tools) {
    const st = getToolStatus(progress, t.id);
    if (st === 'mastered') mastered++;
    else if (st === 'learning') learning++;
    else if (st === 'review') review++;
    else unseen++;
  }

  return {
    total: tools.length,
    mastered,
    learning,
    review,
    unseen,
    bookmarked: progress.bookmarks.length,
    accuracyPct:
      progress.quizStats.answered > 0
        ? Math.round((progress.quizStats.correct / progress.quizStats.answered) * 100)
        : 0,
  };
}

export function createEmptyProgress(): UserProgressState {
  return {
    mastery: {},
    bookmarks: [],
    notes: {},
    customTools: [],
    quizStats: {
      answered: 0,
      correct: 0,
      streak: 0,
      bestStreak: 0,
    },
    flashcardReviewed: 0,
  };
}

export function sanitizeImportedProgress(raw: unknown): UserProgressState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const base = createEmptyProgress();

  if (obj.mastery && typeof obj.mastery === 'object') {
    for (const [k, v] of Object.entries(obj.mastery as Record<string, unknown>)) {
      if (v === 'unseen' || v === 'review' || v === 'learning' || v === 'mastered') {
        base.mastery[k] = v;
      }
    }
  }

  if (Array.isArray(obj.bookmarks)) {
    base.bookmarks = obj.bookmarks.filter((x): x is string => typeof x === 'string');
  }

  if (obj.notes && typeof obj.notes === 'object') {
    for (const [k, v] of Object.entries(obj.notes as Record<string, unknown>)) {
      if (typeof v === 'string') base.notes[k] = v;
    }
  }

  if (Array.isArray(obj.customTools)) {
    base.customTools = obj.customTools.filter(
      (t): t is ToolEntry =>
        Boolean(t) &&
        typeof t === 'object' &&
        typeof (t as ToolEntry).id === 'string' &&
        typeof (t as ToolEntry).name === 'string' &&
        typeof (t as ToolEntry).mentalModel === 'string'
    );
  }

  if (obj.quizStats && typeof obj.quizStats === 'object') {
    const qs = obj.quizStats as Record<string, unknown>;
    base.quizStats = {
      answered: typeof qs.answered === 'number' && qs.answered >= 0 ? qs.answered : 0,
      correct: typeof qs.correct === 'number' && qs.correct >= 0 ? qs.correct : 0,
      streak: typeof qs.streak === 'number' && qs.streak >= 0 ? qs.streak : 0,
      bestStreak: typeof qs.bestStreak === 'number' && qs.bestStreak >= 0 ? qs.bestStreak : 0,
    };
  }

  if (typeof obj.flashcardReviewed === 'number' && obj.flashcardReviewed >= 0) {
    base.flashcardReviewed = obj.flashcardReviewed;
  }

  return base;
}
