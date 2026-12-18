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
        { class: 'stat-chip' },
        el('span', { class: 'stat-value' }, item.value),
        el('span', { class: 'stat-label' }, item.label)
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
    const btn = el(
      'button',
      {
        type: 'button',
        class: 'pill-btn',
        'aria-pressed': String(activeCategory === id),
      },
      label,
      el('span', { class: 'pill-count' }, `(${count})`)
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
        { class: 'empty-state' },
        el('h2', {}, 'No matching tools found'),
        el('p', { class: 'muted-text' }, 'Try broadening your search keywords or resetting category/status filters.'),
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

    const catBadge = el('span', { class: 'badge' }, cat?.shortLabel ?? tool.category);

    const bookmarkBtn = el(
      'button',
      {
        type: 'button',
        class: 'bookmark-btn',
        'aria-pressed': String(isBookmarked),
        'aria-label': isBookmarked ? `Remove bookmark for ${tool.name}` : `Bookmark ${tool.name}`,
      },
      el('span', { 'aria-hidden': 'true' }, isBookmarked ? '★' : '☆')
    );
    bookmarkBtn.addEventListener('click', () => cb.toggleBookmark(tool.id));

    const titleBtn = el('button', { type: 'button', class: 'card-title-btn' }, tool.name);
    titleBtn.addEventListener('click', () => cb.openToolModal(tool.id));

    const primitives = el(
      'div',
      { class: 'primitives-row' },
      ...tool.keyPrimitives.slice(0, 3).map((p) => el('span', { class: 'primitive-chip' }, p))
    );

    const openBtn = el('button', { type: 'button', class: 'btn btn-secondary btn-sm' }, 'Revise & Practice');
    openBtn.addEventListener('click', () => cb.openToolModal(tool.id));

    gridEl.append(
      el(
        'article',
        { class: 'tool-card' },
        el(
          'div',
          { class: 'card-top' },
          el('div', { class: 'card-badges' }, catBadge, statusBadge, tool.isCustom ? el('span', { class: 'badge' }, 'Custom') : null),
          bookmarkBtn
        ),
        titleBtn,
        el('p', { class: 'card-tagline' }, tool.tagline),
        el('p', { class: 'card-mental-preview' }, tool.mentalModel),
        primitives,
        el(
          'div',
          { class: 'card-footer' },
          el('span', { class: 'tier-label' }, tool.tier),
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
    el('span', { class: 'badge' }, cat?.label ?? tool.category),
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
          class: 'btn btn-sm btn-ghost',
        },
        'Official Docs ↗'
      )
    : null;

  bodyEl.append(
    el(
      'div',
      { class: 'mastery-bar' },
      el('div', { class: 'mastery-buttons' }, ...masteryBtns),
      el('div', { class: 'mastery-buttons' }, bmBtn, docsLink)
    )
  );

  // Mental Model & Architecture
  bodyEl.append(
    el(
      'section',
      { class: 'detail-section callout-box' },
      el('h2', {}, 'Core Mental Model'),
      el('p', {}, tool.mentalModel),
      el('p', { class: 'muted-text' }, `Architecture: ${tool.architectureSummary} · Scaling: ${tool.scalingModel}`)
    )
  );

  // When to Use + Gotchas
  bodyEl.append(
    el(
      'div',
      { class: 'detail-grid-2' },
      el(
        'section',
        { class: 'detail-section callout-box' },
        el('h2', {}, 'When to Use'),
        el('ul', { class: 'clean-list' }, ...tool.whenToUse.map((item) => el('li', {}, item)))
      ),
      el(
        'section',
        { class: 'detail-section callout-box callout-warn' },
        el('h2', {}, 'Production Gotchas & Tradeoffs'),
        el('ul', { class: 'clean-list' }, ...tool.gotchas.map((item) => el('li', {}, item)))
      )
    )
  );

  // Key Primitives
  bodyEl.append(
    el(
      'section',
      { class: 'detail-section' },
      el('h2', {}, 'Key Concepts to Recall'),
      el('div', { class: 'primitives-row' }, ...tool.keyPrimitives.map((p) => el('span', { class: 'primitive-chip' }, p)))
    )
  );

  // Copy-Ready Cheat Sheet
  const captionId = `cheat-caption-${tool.id}`;
  const copyBtn = el('button', { type: 'button', class: 'btn btn-sm btn-secondary' }, 'Copy Snippet');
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
      { class: 'code-figure' },
      el(
        'figcaption',
        { id: captionId, class: 'code-header' },
        el('span', {}, `${tool.cheatSheetTitle} (${tool.cheatSheetLang})`),
        copyBtn
      ),
      el(
        'pre',
        {
          class: 'code-pre',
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
        { class: 'detail-section' },
        el('h2', {}, 'Alternatives & Comparisons'),
        el(
          'div',
          { class: 'clean-list' },
          ...tool.alternatives.map((alt) => {
            const target = cb.getTools().find((t) => t.id === alt.idOrName);
            const row = el('div', { class: 'callout-box' });
            row.append(el('strong', {}, target ? target.name : alt.idOrName), `: ${alt.contrast} `);
            if (target && allToolIds.has(target.id)) {
              const cmpBtn = el('button', { type: 'button', class: 'btn btn-sm btn-ghost' }, `Compare ${tool.name} vs ${target.name}`);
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
  const quizWrap = el('section', { class: 'detail-section callout-box' }, el('h2', {}, 'Quick Recall Check'), el('p', {}, tool.quiz.scenario));
  const feedbackEl = el('p', { class: 'muted-text' });
  const optList = el('div', { class: 'quiz-options' });
  tool.quiz.options.forEach((optText, idx) => {
    const btn = el('button', { type: 'button', class: 'btn quiz-option-btn' }, optText);
    btn.addEventListener('click', () => {
      const allBtns = Array.from(optList.querySelectorAll('button'));
      allBtns.forEach((b, i) => {
        b.disabled = true;
        if (i === tool.quiz.correctIndex) b.classList.add('quiz-option-correct');
        else if (i === idx) b.classList.add('quiz-option-wrong');
      });
      const isRight = idx === tool.quiz.correctIndex;
      cb.recordQuizAnswer(isRight);
      feedbackEl.textContent = `${isRight ? 'Correct!' : 'Not quite.'} ${tool.quiz.explanation}`;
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
    placeholder: 'Write your own project gotchas, interview notes, or CLI reminders...',
  }) as HTMLTextAreaElement;
  noteArea.value = progress.notes[tool.id] ?? '';
  const noteStatus = el('span', { class: 'muted-text' });
  const saveNoteBtn = el('button', { type: 'button', class: 'btn btn-secondary btn-sm' }, 'Save Note');
  saveNoteBtn.addEventListener('click', () => {
    cb.saveNote(tool.id, noteArea.value);
    noteStatus.textContent = 'Saved locally.';
    announce('Personal note saved');
  });

  const noteActions = el('div', { class: 'form-actions' }, noteStatus, saveNoteBtn);
  if (tool.isCustom) {
    const delBtn = el('button', { type: 'button', class: 'btn btn-danger btn-sm' }, 'Delete Custom Tool');
    delBtn.addEventListener('click', () => {
      cb.deleteCustomTool(tool.id);
      dialog.close();
    });
    noteActions.prepend(delBtn);
  }

  bodyEl.append(
    el(
      'section',
      { class: 'detail-section' },
      el('label', { for: noteId }, el('h2', {}, 'Personal Revision Notes')),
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
          { class: 'empty-state' },
          el('h2', {}, 'No flashcards in this selection'),
          el('p', { class: 'muted-text' }, 'Try switching Deck to "All Cards" or bookmarking tools in Explore.')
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
      { class: 'flashcard-card' },
      el(
        'div',
        { class: 'card-badges' },
        el('span', { class: 'badge' }, cat?.shortLabel ?? current.category),
        el('span', { class: 'badge' }, current.toolName),
        el('span', { class: `badge ${stMeta.cls}` }, el('span', { 'aria-hidden': 'true' }, stMeta.symbol), stMeta.label)
      ),
      el('h2', { class: 'flashcard-question' }, current.card.question),
      el('p', { class: 'muted-text' }, `Hint: ${current.card.hint}`)
    );

    if (!this.flipped) {
      const revealBtn = el('button', { type: 'button', class: 'btn btn-primary' }, 'Reveal Answer (Space)');
      revealBtn.addEventListener('click', () => this.flip());
      const openBtn = el('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, `Open ${current.toolName} Guide`);
      openBtn.addEventListener('click', () => this.cb.openToolModal(current.toolId));
      cardEl.append(el('div', { class: 'button-row' }, revealBtn, openBtn));
    } else {
      cardEl.append(
        el(
          'div',
          { class: 'flashcard-answer-box' },
          el('strong', {}, 'Answer'),
          el('p', {}, current.card.answer)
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

      cardEl.append(el('div', { class: 'button-row' }, btnAgain, btnLearning, btnMastered));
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
    this.scoreMetaEl.textContent = `Round: ${this.index + 1}/${Math.max(1, this.items.length)} · Streak: ${stats.streak} (Best: ${stats.bestStreak})`;

    if (this.items.length === 0) {
      this.stageEl.append(
        el('div', { class: 'empty-state' }, el('h2', {}, 'No quiz questions available for this domain.'))
      );
      return;
    }

    if (this.index >= this.items.length) {
      const againBtn = el('button', { type: 'button', class: 'btn btn-primary' }, 'Start Another Round');
      againBtn.addEventListener('click', () => this.startNewRound());
      this.stageEl.append(
        el(
          'article',
          { class: 'quiz-card' },
          el('h2', {}, `Round Complete: ${this.roundCorrect} / ${this.items.length}`),
          el('p', { class: 'muted-text' }, 'Missed scenarios are automatically marked "Need Review" so they surface first in Flashcards.'),
          el('div', { class: 'button-row' }, againBtn)
        )
      );
      return;
    }

    const item = this.items[this.index];
    const cat = CATEGORY_MAP.get(item.category);

    const card = el(
      'article',
      { class: 'quiz-card' },
      el(
        'div',
        { class: 'card-badges' },
        el('span', { class: 'badge' }, cat?.shortLabel ?? item.category),
        el('span', { class: 'badge' }, `Topic: ${item.toolName}`)
      ),
      el('h2', { class: 'flashcard-question' }, item.scenario)
    );

    const optionsWrap = el('div', { class: 'quiz-options' });
    const explanationBox = el('div', { class: 'flashcard-answer-box', hidden: true });
    const nextBtn = el('button', { type: 'button', class: 'btn btn-primary', hidden: true }, 'Next Scenario →');
    nextBtn.addEventListener('click', () => {
      this.index++;
      this.answeredCurrent = false;
      this.render();
    });

    item.options.forEach((optText, optIdx) => {
      const btn = el('button', { type: 'button', class: 'btn quiz-option-btn' }, optText);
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
          el('strong', {}, isCorrect ? '✓ Correct!' : '✕ Incorrect — flagged for review'),
          el('p', {}, item.explanation)
        );
        explanationBox.hidden = false;
        nextBtn.hidden = false;
        announce(isCorrect ? `Correct! ${item.explanation}` : `Incorrect. ${item.explanation}`);
      });
      optionsWrap.append(btn);
    });

    card.append(optionsWrap, explanationBox, el('div', { class: 'button-row' }, nextBtn));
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
      el('td', {}, el('ul', { class: 'clean-list' }, ...items.map((x) => el('li', {}, x))));

    const rows: Array<[string, HTMLElement, HTMLElement]> = [
      ['Domain & Tier', el('td', {}, `${CATEGORY_MAP.get(a.category)?.shortLabel} · ${a.tier}`), el('td', {}, `${CATEGORY_MAP.get(b.category)?.shortLabel} · ${b.tier}`)],
      ['Mental Model', el('td', {}, a.mentalModel), el('td', {}, b.mentalModel)],
      ['Architecture', el('td', {}, a.architectureSummary), el('td', {}, b.architectureSummary)],
      ['Scaling Model', el('td', {}, a.scalingModel), el('td', {}, b.scalingModel)],
      ['When to Use', listCell(a.whenToUse), listCell(b.whenToUse)],
      ['Gotchas / Limits', listCell(a.gotchas), listCell(b.gotchas)],
      ['Key Primitives', el('td', {}, a.keyPrimitives.join(' · ')), el('td', {}, b.keyPrimitives.join(' · '))],
    ];

    tableWrap.append(
      el(
        'table',
        { class: 'compare-table' },
        el('caption', {}, `Architecture Comparison: ${a.name} vs ${b.name}`),
        el(
          'thead',
          {},
          el(
            'tr',
            {},
            el('th', { scope: 'col' }, 'Dimension'),
            el('th', { scope: 'col' }, a.name),
            el('th', { scope: 'col' }, b.name)
          )
        ),
        el(
          'tbody',
          {},
          ...rows.map(([label, cellA, cellB]) =>
            el('tr', {}, el('th', { scope: 'row' }, label), cellA, cellB)
          )
        )
      )
    );
  };

  selectA.onchange = renderTable;
  selectB.onchange = renderTable;
  renderTable();
}
