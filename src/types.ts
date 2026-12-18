export type CategoryId =
  | 'databases'
  | 'apis'
  | 'hosting'
  | 'containers'
  | 'devops'
  | 'security'
  | 'messaging'
  | 'runtime'
  | 'ai';

export type MasteryStatus = 'unseen' | 'review' | 'learning' | 'mastered';

export type ToolTier = 'Core Essential' | 'Industry Standard' | 'Specialized';

export interface FlashcardItem {
  question: string;
  answer: string;
  hint: string;
}

export interface QuizQuestion {
  scenario: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface ToolEntry {
  id: string;
  name: string;
  category: CategoryId;
  tagline: string;
  tier: ToolTier;
  officialUrl: string;
  tags: string[];
  mentalModel: string;
  architectureSummary: string;
  scalingModel: string;
  whenToUse: string[];
  gotchas: string[];
  keyPrimitives: string[];
  cheatSheetTitle: string;
  cheatSheetLang: string;
  cheatSheet: string;
  alternatives: Array<{ idOrName: string; contrast: string }>;
  flashcards: FlashcardItem[];
  quiz: QuizQuestion;
  isCustom?: boolean;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  description: string;
  iconName: string;
}

export interface ComparisonPreset {
  id: string;
  title: string;
  subtitle: string;
  toolIds: [string, string];
}

export interface UserProgressState {
  mastery: Record<string, MasteryStatus>;
  bookmarks: string[];
  notes: Record<string, string>;
  customTools: ToolEntry[];
  quizStats: {
    answered: number;
    correct: number;
    streak: number;
    bestStreak: number;
  };
  flashcardReviewed: number;
}
