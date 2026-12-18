import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_TOOLS, CATEGORIES, COMPARISON_PRESETS } from '../src/data/index.ts';
import {
  buildFlashcardDeck,
  buildQuizRound,
  computeSummaryStats,
  createEmptyProgress,
  filterTools,
  sanitizeImportedProgress,
} from '../src/logic/catalog.ts';

test('builtin tools catalog integrity and coverage', () => {
  assert.ok(BUILTIN_TOOLS.length >= 35, `Expected at least 35 tools, got ${BUILTIN_TOOLS.length}`);

  const validCategories = new Set(CATEGORIES.map((c) => c.id));
  const ids = new Set<string>();

  for (const tool of BUILTIN_TOOLS) {
    assert.ok(!ids.has(tool.id), `Duplicate tool id: ${tool.id}`);
    ids.add(tool.id);

    assert.ok(validCategories.has(tool.category), `Invalid category on ${tool.id}: ${tool.category}`);
    assert.ok(tool.mentalModel.trim().length > 20, `Missing mentalModel on ${tool.id}`);
    assert.ok(tool.whenToUse.length >= 1, `Missing whenToUse on ${tool.id}`);
    assert.ok(tool.gotchas.length >= 1, `Missing gotchas on ${tool.id}`);
    assert.ok(tool.flashcards.length >= 1, `Missing flashcards on ${tool.id}`);
    assert.equal(tool.quiz.options.length, 4, `Quiz must have 4 options on ${tool.id}`);
    assert.ok(
      tool.quiz.correctIndex >= 0 && tool.quiz.correctIndex <= 3,
      `Invalid quiz correctIndex on ${tool.id}`
    );
  }

  for (const preset of COMPARISON_PRESETS) {
    assert.ok(ids.has(preset.toolIds[0]), `Comparison preset missing tool A: ${preset.toolIds[0]}`);
    assert.ok(ids.has(preset.toolIds[1]), `Comparison preset missing tool B: ${preset.toolIds[1]}`);
  }
});

test('filterTools filters by search query, category, bookmark, and personal notes', () => {
  const progress = createEmptyProgress();
  progress.bookmarks.push('redis');
  progress.notes['postgresql'] = 'Remember PgBouncer transaction pooling';
  progress.mastery['postgresql'] = 'mastered';

  const byText = filterTools(BUILTIN_TOOLS, progress, {
    query: 'pgbouncer',
    category: 'all',
    status: 'all',
    tier: 'all',
  });
  assert.ok(byText.some((t) => t.id === 'postgresql'));

  const byBookmark = filterTools(BUILTIN_TOOLS, progress, {
    query: '',
    category: 'all',
    status: 'bookmarked',
    tier: 'all',
  });
  assert.deepEqual(
    byBookmark.map((t) => t.id),
    ['redis']
  );

  const byMastered = filterTools(BUILTIN_TOOLS, progress, {
    query: '',
    category: 'databases',
    status: 'mastered',
    tier: 'all',
  });
  assert.deepEqual(
    byMastered.map((t) => t.id),
    ['postgresql']
  );
});

test('buildFlashcardDeck prioritizes review -> unseen -> learning and skips mastered in due mode', () => {
  const progress = createEmptyProgress();
  progress.mastery['postgresql'] = 'mastered';
  progress.mastery['redis'] = 'review';
  progress.mastery['mongodb'] = 'learning';

  const deck = buildFlashcardDeck(BUILTIN_TOOLS, progress, 'databases', 'due');
  assert.ok(deck.every((d) => d.toolId !== 'postgresql'));
  assert.equal(deck[0].toolId, 'redis');
  assert.equal(deck[deck.length - 1].toolId, 'mongodb');
});

test('buildQuizRound respects category filter and limit', () => {
  const round = buildQuizRound(BUILTIN_TOOLS, 'hosting', 5, () => 0.42);
  assert.equal(round.length, 5);
  assert.ok(round.every((q) => q.category === 'hosting'));
});

test('computeSummaryStats and sanitizeImportedProgress handle edge cases safely', () => {
  const progress = createEmptyProgress();
  progress.mastery['postgresql'] = 'mastered';
  progress.mastery['redis'] = 'review';
  progress.quizStats = { answered: 4, correct: 3, streak: 2, bestStreak: 2 };

  const stats = computeSummaryStats(BUILTIN_TOOLS, progress);
  assert.equal(stats.mastered, 1);
  assert.equal(stats.review, 1);
  assert.equal(stats.accuracyPct, 75);

  assert.equal(sanitizeImportedProgress(null), null);
  const sanitized = sanitizeImportedProgress({
    mastery: { postgresql: 'mastered', bad: 'invalid-status' },
    bookmarks: ['redis', 123],
    quizStats: { answered: 2, correct: 1, streak: 1, bestStreak: 1 },
  });
  if (!sanitized) {
    assert.fail('Expected non-null sanitized progress');
  }
  assert.equal(sanitized.mastery['postgresql'], 'mastered');
  assert.equal(sanitized.mastery['bad'], undefined);
  assert.deepEqual(sanitized.bookmarks, ['redis']);
});
