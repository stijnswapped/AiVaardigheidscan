export type Role = 'student' | 'docent';
export type ScanLength = 'quick' | 'full';

export type QuestionType = 'likert' | 'multiple-choice' | 'scenario' | 'multi-select' | 'ranking';
export type WeightType = 'self-assessment' | 'behavior' | 'knowledge' | 'scenario' | 'ranking';

export type Category =
  | 'basiskennis'
  | 'prompting'
  | 'kritisch-beoordelen'
  | 'praktische-toepassing'
  | 'ethiek-privacy'
  | 'integratie';

export const CATEGORY_LABELS: Record<Category, string> = {
  'basiskennis': 'Basiskennis',
  'prompting': 'Prompting & instructies',
  'kritisch-beoordelen': 'Kritisch beoordelen',
  'praktische-toepassing': 'Praktische toepassing',
  'ethiek-privacy': 'Ethiek & privacy',
  'integratie': 'Integratie in onderwijs',
};

export const CATEGORY_ICONS: Record<Category, string> = {
  'basiskennis': '🧠',
  'prompting': '💬',
  'kritisch-beoordelen': '🔍',
  'praktische-toepassing': '🛠️',
  'ethiek-privacy': '🛡️',
  'integratie': '🎓',
};

export interface QuestionOption {
  label: string;
  value: number;
  description?: string;
}

export interface RankingItem {
  id: string;
  label: string;
}

export interface Question {
  id: string;
  roles: Role[];
  category: Category;
  type: QuestionType;
  weightType: WeightType;
  prompt: string;
  promptDocent?: string;
  context?: string;
  contextDocent?: string;
  options: QuestionOption[];
  /** Ranking only: items to order. */
  items?: RankingItem[];
  /** Ranking only: ideal order of item ids, best to worst. */
  correctOrder?: string[];
  maxScore: number;
  improvementTags: string[];
  scanLengths: ScanLength[];
}

export const WEIGHT_MAP: Record<WeightType, number> = {
  'self-assessment': 0.8,
  'behavior': 1.1,
  'knowledge': 1.3,
  'scenario': 1.5,
  'ranking': 1.4,
};

export const LEVEL_LABELS = [
  { min: 0, max: 20, label: 'Starter', description: 'Je staat aan het begin van je AI-reis. Er is veel te ontdekken!' },
  { min: 21, max: 40, label: 'Ontdekker', description: 'Je hebt de eerste stappen gezet. Blijf experimenteren en leren.' },
  { min: 41, max: 60, label: 'Gebruiker', description: 'Je hebt een goede basis. Tijd om te verdiepen.' },
  { min: 61, max: 80, label: 'Slimme Toepasser', description: 'Je zet AI bewust en effectief in. Voorbeeld voor anderen.' },
  { min: 81, max: 100, label: 'Strategische AI-gebruiker', description: 'Je beheerst AI op hoog niveau en integreert het strategisch.' },
];

export interface CategoryScore {
  category: Category;
  label: string;
  score: number;
  icon: string;
}

export interface Insight {
  title: string;
  description: string;
  tone: 'positive' | 'attention' | 'neutral';
}

export interface ActionItem {
  category: Category;
  title: string;
  step: string;
}

export interface ScanResult {
  overallScore: number;
  level: typeof LEVEL_LABELS[number];
  categoryScores: CategoryScore[];
  strongest: CategoryScore;
  weakest: CategoryScore;
  summary: string;
  verdict: string;
  insights: Insight[];
  actionPlan: ActionItem[];
  recommendations: Recommendation[];
  nextStep: string;
  confidenceAdjusted: boolean;
}

export interface Recommendation {
  category: Category;
  title: string;
  description: string;
  actionItems: string[];
}

export interface Answer {
  questionId: string;
  /** number for likert/MC, number[] for multi-select, string[] for ranking (item ids in chosen order). */
  value: number | number[] | string[];
}
