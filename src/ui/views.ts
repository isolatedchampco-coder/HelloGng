import { CATEGORIES, COMPARISON_PRESETS } from '../data';
import type { CategoryId, MasteryStatus, ToolEntry, UserProgressState } from '../types';
import {
  buildFlashcardDeck,
  buildQuizRound,
  computeSummaryStats,
  filterTools,
  getToolStatus,
  type DeckCard,
  type ExploreFilter,
  type QuizItem,
} from '../logic/catalog';
import { announce, clearChildren, copyToClipboard, el } from './dom';

const STATUS_META: Record<MasteryStatus, { label: string; symbol: string; cls: string }> = {
  unseen: { label: 'Unseen', symbol: '○', cls: '' },
  review: { label: 'Need Review', symbol: '↻', cls: 'badge-review' },
  learning: { label: 'Learning', symbol: '◐', cls: 'badge-learning' },
  mastered: { label: 'Mastered', symbol: '✓', cls: 'badge-mastered' },
};

const CATEGORY_DOT_CLASS: Record<CategoryId, string> = {
  databases: 'bg-indigo-400',
  apis: 'bg-sky-400',
  hosting: 'bg-emerald-400',
  containers: 'bg-violet-400',
  devops: 'bg-amber-400',
  security: 'bg-rose-400',
  messaging: 'bg-teal-400',
  runtime: 'bg-blue-400',
  ai: 'bg-fuchsia-400',
};

const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));

export interface AppCallbacks {
  getTools: () => ToolEntry[];
  getProgress: () => UserProgressState;
  setMastery: (toolId: string, status: MasteryStatus) => void;
  toggleBookmark: (toolId: string) => void;
  saveNote: (toolId: string, note: string) => void;
  deleteCustomTool: (toolId: string) => void;
  recordQuizAnswer: (correct: boolean) => void;
  incrementFlashcardCount: () => void;
  openToolModal: (toolId: string) => void;
  compareTools: (toolA: string, toolB: string) => void;
}

export function renderStatsBar(container: HTMLElement, tools: ToolEntry[], progress: UserProgressState): void {
  const s = computeSummaryStats(tools, progress);
  clearChildren(container);

  const items = [
    { value: `${s.mastered}/${s.total}`, label: 'Mastered' },
    { value: String(s.review), label: 'Need Review' },
    { value: String(s.bookmarked), label: 'Bookmarked' },
    {
      value: progress.quizStats.answered > 0 ? `${s.accuracyPct}%` : '—',
      label: `Quiz (${progress.quizStats.correct}/${progress.quizStats.answered})`,
    },
  ];

  for (const item of items) {
    container.append(
      el(
        'div',
        { class: 'flex min-w-[96px] flex-col rounded-xl border border-hairline bg-subtle px-3.5 py-2' },
        el('span', { class: 'text-lg font-extrabold leading-tight text-ink' }, item.value),
        el('span', { class: 'text-xs font-semibold text-ink-muted' }, item.label)
      )
    );
  }
}

export function renderCategoryPills(
  container: HTMLElement,
  tools: ToolEntry[],
  activeCategory: CategoryId | 'all',
  onSelect: (cat: CategoryId | 'all') => void
): void {
  clearChildren(container);
  const counts = new Map<string, number>();
  for (const t of tools) {
    counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
  }

  const makePill = (id: CategoryId | 'all', label: string, count: number) => {
    const dot =
      id !== 'all'
        ? el('span', { class: `size-2 rounded-full ${CATEGORY_DOT_CLASS[id]}`, 'aria-hidden': 'true' })
        : null;
    const btn = el(
      'button',
      {
        type: 'button',
        class: 'pill-btn',
        'aria-pressed': String(activeCategory === id),
      },
      dot,
      label,
      el('span', { class: 'text-[0.75em] opacity-80' }, `(${count})`)
    );
    btn.addEventListener('click', () => onSelect(id));
    return btn;
  };

  container.append(makePill('all', 'All Domains', tools.length));
  for (const cat of CATEGORIES) {
    container.append(makePill(cat.id, cat.shortLabel, counts.get(cat.id) ?? 0));
  }
}

export function renderExploreGrid(
  gridEl: HTMLElement,
  countEl: HTMLElement,
  filter: ExploreFilter,
  cb: AppCallbacks,
  onResetFilters: () => void
): void {
  const tools = cb.getTools();
  const progress = cb.getProgress();
  const matches = filterTools(tools, progress, filter);

  countEl.textContent = `Showing ${matches.length} of ${tools.length} developer tools`;
  clearChildren(gridEl);

  if (matches.length === 0) {
    const resetBtn = el('button', { type: 'button', class: 'btn btn-primary' }, 'Clear all filters');
    resetBtn.addEventListener('click', onResetFilters);
    gridEl.append(
      el(
        'div',
        { class: 'surface-card col-span-full flex flex-col items-center gap-3 rounded-2xl border-dashed p-12 text-center' },
        el('h2', { class: 'text-lg font-bold text-ink' }, 'No matching tools found'),
        el('p', { class: 'text-sm text-ink-muted' }, 'Try broadening your search keywords or resetting category/status filters.'),
        resetBtn
      )
    );
    return;
  }

  for (const tool of matches) {
    const status = getToolStatus(progress, tool.id);
    const meta = STATUS_META[status];
    const cat = CATEGORY_MAP.get(tool.category);
    const isBookmarked = progress.bookmarks.includes(tool.id);

    const statusBadge = el(
      'span',
      { class: `badge ${meta.cls}` },
      el('span', { 'aria-hidden': 'true' }, meta.symbol),
      meta.label
    );

    const catBadge = el(
      'span',
      { class: 'badge' },
      el('span', { class: `size-1.5 rounded-full ${CATEGORY_DOT_CLASS[tool.category]}`, 'aria-hidden': 'true' }),
      cat?.shortLabel ?? tool.category
    );

    const bookmarkBtn = el(
      'button',
      {
        type: 'button',
        class: isBookmarked
          ? 'inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-warn-border bg-warn-bg text-warn-text cursor-pointer'
          : 'inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-subtle text-ink-muted hover:text-ink cursor-pointer',
        'aria-pressed': String(isBookmarked),
        'aria-label': isBookmarked ? `Remove bookmark for ${tool.name}` : `Bookmark ${tool.name}`,
      },
      el('span', { 'aria-hidden': 'true' }, isBookmarked ? '★' : '☆')
    );
    bookmarkBtn.addEventListener('click', () => cb.toggleBookmark(tool.id));

    const titleBtn = el(
      'button',
      {
        type: 'button',
        class: 'cursor-pointer border-0 bg-transparent p-0 text-start text-lg font-bold tracking-tight text-ink hover:text-accent hover:underline',
      },
      tool.name
    );
    titleBtn.addEventListener('click', () => cb.openToolModal(tool.id));

    const primitives = el(
      'div',
      { class: 'mt-auto flex flex-wrap gap-1.5 pt-1' },
      ...tool.keyPrimitives
        .slice(0, 3)
        .map((p) =>
          el('span', { class: 'rounded-md border border-hairline bg-subtle px-2 py-0.5 font-mono text-xs text-ink-2' }, p)
        )
    );

    const openBtn = el('button', { type: 'button', class: 'btn btn-secondary btn-sm' }, 'Revise & Practice');
    openBtn.addEventListener('click', () => cb.openToolModal(tool.id));

    gridEl.append(
      el(
        'article',
        { class: 'surface-card tool-card-motion flex min-w-0 flex-col gap-3 rounded-2xl p-4.5 hover:border-accent' },
        el(
          'div',
          { class: 'flex items-start justify-between gap-2' },
          el(
            'div',
            { class: 'flex flex-wrap items-center gap-1.5' },
            catBadge,
            statusBadge,
            tool.isCustom ? el('span', { class: 'badge' }, 'Custom') : null
          ),
          bookmarkBtn
        ),
        titleBtn,
        el('p', { class: 'text-sm leading-snug text-ink-2' }, tool.tagline),
        el('p', { class: 'card-clamp-3 text-[0.84rem] text-ink-muted' }, tool.mentalModel),
        primitives,
        el(
          'div',
          { class: 'flex items-center justify-between gap-2 border-t border-hairline pt-3' },
          el('span', { class: 'text-xs font-semibold text-ink-muted' }, tool.tier),
          openBtn
        )
      )
    );
  }
}

export function renderToolModal(
  dialog: HTMLDialogElement,
  tool: ToolEntry,
  cb: AppCallbacks
): void {
  const progress = cb.getProgress();
  const status = getToolStatus(progress, tool.id);
  const cat = CATEGORY_MAP.get(tool.category);
  const isBookmarked = progress.bookmarks.includes(tool.id);

  const badgesEl = document.getElementById('tool-dialog-badges')!;
  const titleEl = document.getElementById('tool-dialog-title')!;
  const taglineEl = document.getElementById('tool-dialog-tagline')!;
  const bodyEl = document.getElementById('tool-dialog-body')!;

  clearChildren(badgesEl);
  const stMeta = STATUS_META[status];
  badgesEl.append(
    el(
      'span',
      { class: 'badge' },
      el('span', { class: `size-1.5 rounded-full ${CATEGORY_DOT_CLASS[tool.category]}`, 'aria-hidden': 'true' }),
      cat?.label ?? tool.category
    ),
    el('span', { class: 'badge' }, tool.tier),
    el('span', { class: `badge ${stMeta.cls}` }, el('span', { 'aria-hidden': 'true' }, stMeta.symbol), stMeta.label)
  );

  titleEl.textContent = tool.name;
  taglineEl.textContent = tool.tagline;
  clearChildren(bodyEl);

  // Mastery & Bookmark Action Bar
  const masteryBtns = (['review', 'learning', 'mastered'] as MasteryStatus[]).map((st) => {
    const m = STATUS_META[st];
    const btn = el(
      'button',
      {
        type: 'button',
        class: `btn btn-sm ${status === st ? 'btn-primary' : 'btn-secondary'}`,
        'aria-pressed': String(status === st),
      },
      el('span', { 'aria-hidden': 'true' }, m.symbol),
      m.label
    );
    btn.addEventListener('click', () => {
      cb.setMastery(tool.id, st);
      renderToolModal(dialog, tool, cb);
      announce(`${tool.name} marked as ${m.label}`);
    });
    return btn;
  });

  const bmBtn = el(
    'button',
    {
      type: 'button',
      class: 'btn btn-sm btn-secondary',
      'aria-pressed': String(isBookmarked),
    },
    isBookmarked ? '★ Bookmarked' : '☆ Bookmark'
  );
  bmBtn.addEventListener('click', () => {
    cb.toggleBookmark(tool.id);
    renderToolModal(dialog, tool, cb);
  });

  const docsLink = tool.officialUrl
    ? el(
        'a',
        {
          href: tool.officialUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          class: 'btn btn-sm btn-ghost text-accent',
        },
        'Official Docs ↗'
      )
    : null;

  bodyEl.append(
    el(
      'div',
      { class: 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-subtle p-3.5' },
      el('div', { class: 'flex flex-wrap gap-1.5' }, ...masteryBtns),
      el('div', { class: 'flex flex-wrap gap-1.5' }, bmBtn, docsLink)
    )
  );

  // Mental Model & Architecture
  bodyEl.append(
    el(
      'section',
      { class: 'flex flex-col gap-2 rounded-xl border border-hairline bg-subtle p-4' },
      el('h2', { class: 'text-base font-bold text-ink' }, 'Core Mental Model'),
      el('p', { class: 'text-sm leading-relaxed text-ink-2' }, tool.mentalModel),
      el(
        'p',
        { class: 'border-t border-hairline pt-2 text-xs text-ink-muted' },
        `Architecture: ${tool.architectureSummary} · Scaling: ${tool.scalingModel}`
      )
    )
  );

  // When to Use + Gotchas
  bodyEl.append(
    el(
      'div',
      { class: 'grid grid-cols-1 gap-3.5 sm:grid-cols-2' },
      el(
        'section',
        { class: 'flex flex-col gap-2 rounded-xl border border-hairline bg-subtle p-4' },
        el('h2', { class: 'text-base font-bold text-ink' }, 'When to Use'),
        el(
          'ul',
          { class: 'list-disc space-y-1.5 pl-5 text-sm text-ink-2' },
          ...tool.whenToUse.map((item) => el('li', {}, item))
        )
      ),
      el(
        'section',
        { class: 'flex flex-col gap-2 rounded-xl border border-warn-border bg-warn-bg p-4' },
        el('h2', { class: 'text-base font-bold text-warn-text' }, 'Production Gotchas & Tradeoffs'),
        el(
          'ul',
          { class: 'list-disc space-y-1.5 pl-5 text-sm text-ink' },
          ...tool.gotchas.map((item) => el('li', {}, item))
        )
      )
    )
  );

  // Key Primitives
  bodyEl.append(
    el(
      'section',
      { class: 'flex flex-col gap-2' },
      el('h2', { class: 'text-base font-bold text-ink' }, 'Key Concepts to Recall'),
      el(
        'div',
        { class: 'flex flex-wrap gap-1.5' },
        ...tool.keyPrimitives.map((p) =>
          el('span', { class: 'rounded-md border border-hairline bg-subtle px-2.5 py-1 font-mono text-xs text-ink-2' }, p)
        )
      )
    )
  );

  // Copy-Ready Cheat Sheet
  const captionId = `cheat-caption-${tool.id}`;
  const copyBtn = el(
    'button',
    {
      type: 'button',
      class: 'inline-flex items-center rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-100 hover:bg-white/20 cursor-pointer',
    },
    'Copy Snippet'
  );
  copyBtn.addEventListener('click', async () => {
    const ok = await copyToClipboard(tool.cheatSheet);
    copyBtn.textContent = ok ? 'Copied!' : 'Copy failed';
    announce(ok ? 'Snippet copied to clipboard' : 'Could not access clipboard');
    window.setTimeout(() => {
      copyBtn.textContent = 'Copy Snippet';
    }, 1800);
  });

  bodyEl.append(
    el(
      'figure',
      { class: 'overflow-hidden rounded-xl border border-hairline bg-code text-slate-200' },
      el(
        'figcaption',
        {
          id: captionId,
          class: 'flex items-center justify-between gap-3 border-b border-white/10 bg-code-bar px-4 py-2 text-xs font-medium text-slate-300',
        },
        el('span', {}, `${tool.cheatSheetTitle} (${tool.cheatSheetLang})`),
        copyBtn
      ),
      el(
        'pre',
        {
          class: 'm-0 overflow-x-auto px-4 py-3.5 font-mono text-[0.82rem] leading-relaxed text-slate-100',
          style: 'color-scheme: dark;',
          role: 'region',
          'aria-labelledby': captionId,
          tabindex: '0',
        },
        el('code', {}, tool.cheatSheet)
      )
    )
  );

  // Alternatives / Quick Compare
  if (tool.alternatives.length > 0) {
    const allToolIds = new Set(cb.getTools().map((t) => t.id));
    bodyEl.append(
      el(
        'section',
        { class: 'flex flex-col gap-2' },
        el('h2', { class: 'text-base font-bold text-ink' }, 'Alternatives & Comparisons'),
        el(
          'div',
          { class: 'flex flex-col gap-2' },
          ...tool.alternatives.map((alt) => {
            const target = cb.getTools().find((t) => t.id === alt.idOrName);
            const row = el('div', { class: 'flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle px-3.5 py-2.5 text-sm text-ink-2' });
            row.append(
              el('span', {}, el('strong', { class: 'text-ink' }, target ? target.name : alt.idOrName), `: ${alt.contrast}`)
            );
            if (target && allToolIds.has(target.id)) {
              const cmpBtn = el(
                'button',
                { type: 'button', class: 'btn btn-sm btn-ghost text-accent' },
                `Compare vs ${target.name} →`
              );
              cmpBtn.addEventListener('click', () => {
                dialog.close();
                cb.compareTools(tool.id, target.id);
              });
              row.append(cmpBtn);
            }
            return row;
          })
        )
      )
    );
  }

  // Inline Mini Quick-Check Quiz
  const quizWrap = el(
    'section',
    { class: 'flex flex-col gap-2.5 rounded-xl border border-hairline bg-subtle p-4' },
    el('h2', { class: 'text-base font-bold text-ink' }, 'Quick Recall Check'),
    el('p', { class: 'text-sm text-ink-2' }, tool.quiz.scenario)
  );
  const feedbackEl = el('p', { class: 'text-sm font-medium text-ink-muted' });
  const optList = el('div', { class: 'flex flex-col gap-2' });
  tool.quiz.options.forEach((optText, idx) => {
    const btn = el(
      'button',
      { type: 'button', class: 'btn !justify-start !text-start !font-medium !py-2.5 !h-auto' },
      optText
    );
    btn.addEventListener('click', () => {
      const allBtns = Array.from(optList.querySelectorAll('button'));
      allBtns.forEach((b, i) => {
        b.disabled = true;
        if (i === tool.quiz.correctIndex) b.classList.add('quiz-option-correct');
        else if (i === idx) b.classList.add('quiz-option-wrong');
      });
      const isRight = idx === tool.quiz.correctIndex;
      cb.recordQuizAnswer(isRight);
      feedbackEl.textContent = `${isRight ? '✓ Correct!' : '✕ Not quite.'} ${tool.quiz.explanation}`;
      announce(feedbackEl.textContent);
    });
    optList.append(btn);
  });
  quizWrap.append(optList, feedbackEl);
  bodyEl.append(quizWrap);

  // Personal Notes
  const noteId = `note-${tool.id}`;
  const noteArea = el('textarea', {
    id: noteId,
    rows: '3',
    class: 'field-control',
    placeholder: 'Write your own project gotchas, interview notes, or CLI reminders...',
  }) as HTMLTextAreaElement;
  noteArea.value = progress.notes[tool.id] ?? '';
  const noteStatus = el('span', { class: 'text-xs font-medium text-ok-text' });
  const saveNoteBtn = el('button', { type: 'button', class: 'btn btn-secondary btn-sm' }, 'Save Note');
  saveNoteBtn.addEventListener('click', () => {
    cb.saveNote(tool.id, noteArea.value);
    noteStatus.textContent = 'Saved locally.';
    announce('Personal note saved');
  });

  const noteActions = el('div', { class: 'flex items-center justify-end gap-2.5' }, noteStatus, saveNoteBtn);
  if (tool.isCustom) {
    const delBtn = el('button', { type: 'button', class: 'btn btn-danger btn-sm mr-auto' }, 'Delete Custom Tool');
    delBtn.addEventListener('click', () => {
      cb.deleteCustomTool(tool.id);
      dialog.close();
    });
    noteActions.prepend(delBtn);
  }

  bodyEl.append(
    el(
      'section',
      { class: 'flex flex-col gap-2' },
      el('label', { for: noteId }, el('h2', { class: 'text-base font-bold text-ink' }, 'Personal Revision Notes')),
      noteArea,
      noteActions
    )
  );
}

export class FlashcardsController {
  private deck: DeckCard[] = [];
  private index = 0;
  private flipped = false;

  constructor(
    private stageEl: HTMLElement,
    private counterEl: HTMLElement,
    private catSelect: HTMLSelectElement,
    private scopeSelect: HTMLSelectElement,
    private cb: AppCallbacks
  ) {}

  rebuild(): void {
    const cat = (this.catSelect.value || 'all') as CategoryId | 'all';
    const scope = (this.scopeSelect.value || 'due') as 'due' | 'bookmarked' | 'all';
    this.deck = buildFlashcardDeck(this.cb.getTools(), this.cb.getProgress(), cat, scope);
    this.index = 0;
    this.flipped = false;
    this.render();
  }

  flip(): void {
    if (this.deck.length === 0) return;
    this.flipped = !this.flipped;
    this.render();
  }

  render(): void {
    clearChildren(this.stageEl);
    if (this.deck.length === 0) {
      this.counterEl.textContent = '0 cards';
      this.stageEl.append(
        el(
          'div',
          { class: 'surface-card flex flex-col items-center gap-3 rounded-2xl border-dashed p-12 text-center' },
          el('h2', { class: 'text-lg font-bold text-ink' }, 'No flashcards in this selection'),
          el('p', { class: 'text-sm text-ink-muted' }, 'Try switching Deck to "All Cards" or bookmarking tools in Explore.')
        )
      );
      return;
    }

    const current = this.deck[this.index];
    const cat = CATEGORY_MAP.get(current.category);
    const stMeta = STATUS_META[getToolStatus(this.cb.getProgress(), current.toolId)];
    this.counterEl.textContent = `Card ${this.index + 1} of ${this.deck.length}`;

    const cardEl = el(
      'article',
      { class: 'surface-card flex flex-col gap-5 rounded-2xl p-6 sm:p-8' },
      el(
        'div',
        { class: 'flex flex-wrap items-center gap-1.5' },
        el(
          'span',
          { class: 'badge' },
          el('span', { class: `size-1.5 rounded-full ${CATEGORY_DOT_CLASS[current.category]}`, 'aria-hidden': 'true' }),
          cat?.shortLabel ?? current.category
        ),
        el('span', { class: 'badge' }, current.toolName),
        el('span', { class: `badge ${stMeta.cls}` }, el('span', { 'aria-hidden': 'true' }, stMeta.symbol), stMeta.label)
      ),
      el('h2', { class: 'text-[clamp(1.1rem,1rem+0.55vw,1.4rem)] font-bold text-ink' }, current.card.question),
      el('p', { class: 'text-sm text-ink-muted' }, `Hint: ${current.card.hint}`)
    );

    if (!this.flipped) {
      const revealBtn = el('button', { type: 'button', class: 'btn btn-primary' }, 'Reveal Answer (Space)');
      revealBtn.addEventListener('click', () => this.flip());
      const openBtn = el('button', { type: 'button', class: 'btn btn-ghost btn-sm text-accent' }, `Open ${current.toolName} Guide`);
      openBtn.addEventListener('click', () => this.cb.openToolModal(current.toolId));
      cardEl.append(el('div', { class: 'flex flex-wrap gap-2.5' }, revealBtn, openBtn));
    } else {
      cardEl.append(
        el(
          'div',
          { class: 'flex flex-col gap-1.5 rounded-xl border border-hairline border-l-4 border-l-accent bg-subtle p-4' },
          el('strong', { class: 'text-sm font-bold text-accent' }, 'Answer'),
          el('p', { class: 'text-sm leading-relaxed text-ink' }, current.card.answer)
        )
      );

      const rate = (nextStatus: MasteryStatus) => {
        this.cb.setMastery(current.toolId, nextStatus);
        this.cb.incrementFlashcardCount();
        this.index = (this.index + 1) % this.deck.length;
        this.flipped = false;
        this.render();
      };

      const btnAgain = el('button', { type: 'button', class: 'btn btn-danger' }, '↻ Need Review');
      btnAgain.addEventListener('click', () => rate('review'));

      const btnLearning = el('button', { type: 'button', class: 'btn btn-secondary' }, '◐ Still Learning');
      btnLearning.addEventListener('click', () => rate('learning'));

      const btnMastered = el('button', { type: 'button', class: 'btn btn-primary' }, '✓ Got It (Mastered)');
      btnMastered.addEventListener('click', () => rate('mastered'));

      cardEl.append(el('div', { class: 'flex flex-wrap gap-2.5' }, btnAgain, btnLearning, btnMastered));
    }

    this.stageEl.append(cardEl);
  }
}

export class QuizController {
  private items: QuizItem[] = [];
  private index = 0;
  private roundCorrect = 0;
  private answeredCurrent = false;

  constructor(
    private stageEl: HTMLElement,
    private scoreMetaEl: HTMLElement,
    private catSelect: HTMLSelectElement,
    private cb: AppCallbacks
  ) {}

  startNewRound(): void {
    const cat = (this.catSelect.value || 'all') as CategoryId | 'all';
    this.items = buildQuizRound(this.cb.getTools(), cat, 10);
    this.index = 0;
    this.roundCorrect = 0;
    this.answeredCurrent = false;
    this.render();
  }

  render(): void {
    clearChildren(this.stageEl);
    const stats = this.cb.getProgress().quizStats;
    this.scoreMetaEl.textContent = `Round: ${Math.min(this.index + 1, Math.max(1, this.items.length))}/${Math.max(1, this.items.length)} · Streak: ${stats.streak} (Best: ${stats.bestStreak})`;

    if (this.items.length === 0) {
      this.stageEl.append(
        el(
          'div',
          { class: 'surface-card flex flex-col items-center gap-3 rounded-2xl border-dashed p-12 text-center' },
          el('h2', { class: 'text-lg font-bold text-ink' }, 'No quiz questions available for this domain.')
        )
      );
      return;
    }

    if (this.index >= this.items.length) {
      const againBtn = el('button', { type: 'button', class: 'btn btn-primary' }, 'Start Another Round');
      againBtn.addEventListener('click', () => this.startNewRound());
      this.stageEl.append(
        el(
          'article',
          { class: 'surface-card flex flex-col gap-4 rounded-2xl p-6 sm:p-8' },
          el('h2', { class: 'text-xl font-bold text-ink' }, `Round Complete: ${this.roundCorrect} / ${this.items.length}`),
          el('p', { class: 'text-sm text-ink-muted' }, 'Missed scenarios are automatically marked "Need Review" so they surface first in Flashcards.'),
          el('div', { class: 'flex flex-wrap gap-2.5' }, againBtn)
        )
      );
      return;
    }

    const item = this.items[this.index];
    const cat = CATEGORY_MAP.get(item.category);

    const card = el(
      'article',
      { class: 'surface-card flex flex-col gap-5 rounded-2xl p-6 sm:p-8' },
      el(
        'div',
        { class: 'flex flex-wrap items-center gap-1.5' },
        el(
          'span',
          { class: 'badge' },
          el('span', { class: `size-1.5 rounded-full ${CATEGORY_DOT_CLASS[item.category]}`, 'aria-hidden': 'true' }),
          cat?.shortLabel ?? item.category
        ),
        el('span', { class: 'badge' }, `Topic: ${item.toolName}`)
      ),
      el('h2', { class: 'text-[clamp(1.08rem,1rem+0.45vw,1.3rem)] font-bold text-ink' }, item.scenario)
    );

    const optionsWrap = el('div', { class: 'flex flex-col gap-2.5' });
    const explanationBox = el('div', {
      class: 'flex flex-col gap-1.5 rounded-xl border border-hairline border-l-4 border-l-accent bg-subtle p-4',
      hidden: true,
    });
    const nextBtn = el('button', { type: 'button', class: 'btn btn-primary', hidden: true }, 'Next Scenario →');
    nextBtn.addEventListener('click', () => {
      this.index++;
      this.answeredCurrent = false;
      this.render();
    });

    item.options.forEach((optText, optIdx) => {
      const btn = el(
        'button',
        { type: 'button', class: 'btn !justify-start !text-start !font-medium !py-3 !h-auto' },
        optText
      );
      btn.addEventListener('click', () => {
        if (this.answeredCurrent) return;
        this.answeredCurrent = true;
        const buttons = Array.from(optionsWrap.querySelectorAll('button'));
        buttons.forEach((b, i) => {
          b.disabled = true;
          if (i === item.correctIndex) b.classList.add('quiz-option-correct');
          else if (i === optIdx) b.classList.add('quiz-option-wrong');
        });
        const isCorrect = optIdx === item.correctIndex;
        if (isCorrect) this.roundCorrect++;
        this.cb.recordQuizAnswer(isCorrect);
        if (!isCorrect) {
          this.cb.setMastery(item.toolId, 'review');
        }
        clearChildren(explanationBox);
        explanationBox.append(
          el(
            'strong',
            { class: isCorrect ? 'text-sm font-bold text-ok-text' : 'text-sm font-bold text-danger-text' },
            isCorrect ? '✓ Correct!' : '✕ Incorrect — flagged for review'
          ),
          el('p', { class: 'text-sm leading-relaxed text-ink-2' }, item.explanation)
        );
        explanationBox.hidden = false;
        nextBtn.hidden = false;
        announce(isCorrect ? `Correct! ${item.explanation}` : `Incorrect. ${item.explanation}`);
      });
      optionsWrap.append(btn);
    });

    card.append(optionsWrap, explanationBox, el('div', { class: 'flex flex-wrap gap-2.5' }, nextBtn));
    this.stageEl.append(card);
  }
}

export function renderComparisonView(
  presetsEl: HTMLElement,
  selectA: HTMLSelectElement,
  selectB: HTMLSelectElement,
  tableWrap: HTMLElement,
  tools: ToolEntry[]
): void {
  clearChildren(presetsEl);
  for (const preset of COMPARISON_PRESETS) {
    const btn = el('button', { type: 'button', class: 'pill-btn' }, preset.title);
    btn.addEventListener('click', () => {
      selectA.value = preset.toolIds[0];
      selectB.value = preset.toolIds[1];
      renderTable();
    });
    presetsEl.append(btn);
  }

  const populateSelect = (sel: HTMLSelectElement, defaultId: string) => {
    const prev = sel.value || defaultId;
    clearChildren(sel);
    for (const t of tools) {
      sel.append(el('option', { value: t.id }, `${t.name} (${CATEGORY_MAP.get(t.category)?.shortLabel ?? t.category})`));
    }
    sel.value = tools.some((t) => t.id === prev) ? prev : tools[0]?.id ?? '';
  };

  populateSelect(selectA, 'postgresql');
  populateSelect(selectB, 'mongodb');

  const renderTable = () => {
    clearChildren(tableWrap);
    const a = tools.find((t) => t.id === selectA.value);
    const b = tools.find((t) => t.id === selectB.value);
    if (!a || !b) return;

    const listCell = (items: string[]) =>
      el(
        'td',
        { class: 'border-b border-hairline px-4 py-3.5 align-top text-sm text-ink-2' },
        el('ul', { class: 'list-disc space-y-1 pl-4' }, ...items.map((x) => el('li', {}, x)))
      );

    const textCell = (txt: string) =>
      el('td', { class: 'border-b border-hairline px-4 py-3.5 align-top text-sm text-ink-2' }, txt);

    const rows: Array<[string, HTMLElement, HTMLElement]> = [
      ['Domain & Tier', textCell(`${CATEGORY_MAP.get(a.category)?.shortLabel} · ${a.tier}`), textCell(`${CATEGORY_MAP.get(b.category)?.shortLabel} · ${b.tier}`)],
      ['Mental Model', textCell(a.mentalModel), textCell(b.mentalModel)],
      ['Architecture', textCell(a.architectureSummary), textCell(b.architectureSummary)],
      ['Scaling Model', textCell(a.scalingModel), textCell(b.scalingModel)],
      ['When to Use', listCell(a.whenToUse), listCell(b.whenToUse)],
      ['Gotchas / Limits', listCell(a.gotchas), listCell(b.gotchas)],
      ['Key Primitives', textCell(a.keyPrimitives.join(' · ')), textCell(b.keyPrimitives.join(' · '))],
    ];

    tableWrap.append(
      el(
        'table',
        { class: 'w-full border-collapse text-start' },
        el(
          'caption',
          { class: 'border-b border-hairline bg-subtle px-4 py-3 text-start text-sm font-bold text-ink' },
          `Architecture Comparison: ${a.name} vs ${b.name}`
        ),
        el(
          'thead',
          {},
          el(
            'tr',
            { class: 'bg-subtle/60' },
            el('th', { scope: 'col', class: 'border-b border-hairline px-4 py-3 text-start text-xs font-bold uppercase tracking-wider text-ink-muted' }, 'Dimension'),
            el('th', { scope: 'col', class: 'border-b border-hairline px-4 py-3 text-start text-sm font-bold text-ink' }, a.name),
            el('th', { scope: 'col', class: 'border-b border-hairline px-4 py-3 text-start text-sm font-bold text-ink' }, b.name)
          )
        ),
        el(
          'tbody',
          {},
          ...rows.map(([label, cellA, cellB]) =>
            el(
              'tr',
              { class: 'hover:bg-subtle/40' },
              el('th', { scope: 'row', class: 'w-44 border-b border-hairline bg-subtle/50 px-4 py-3.5 text-start align-top text-xs font-bold uppercase tracking-wide text-ink-muted' }, label),
              cellA,
              cellB
            )
          )
        )
      )
    );
  };

  selectA.onchange = renderTable;
  selectB.onchange = renderTable;
  renderTable();
}
