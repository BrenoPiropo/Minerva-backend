export const POLICY_VERSION = 'beta-3';
export const QUESTIONS = [
  {
    id: 'p01',
    prompt: 'Complete: I ___ a student.',
    options: ['am', 'is', 'are'],
    correct: 0,
  },
  {
    id: 'p02',
    prompt: 'Qual é a tradução de "Good morning"?',
    options: ['Boa noite', 'Bom dia', 'Até logo'],
    correct: 1,
  },
  {
    id: 'p03',
    prompt: 'Choose the plural of "book".',
    options: ['bookes', 'book', 'books'],
    correct: 2,
  },
  {
    id: 'p04',
    prompt: 'Complete: She ___ coffee every day.',
    options: ['drinks', 'drink', 'drinking'],
    correct: 0,
  },
  {
    id: 'p05',
    prompt: 'Complete: There ___ two apples on the table.',
    options: ['is', 'are', 'am'],
    correct: 1,
  },
  {
    id: 'p06',
    prompt: 'What is the opposite of "hot"?',
    options: ['fast', 'short', 'cold'],
    correct: 2,
  },
] as const;

export const LEVELS = ['A1_INICIO', 'A1_REVISAO'] as const;
export const GOALS = ['geral', 'viagem', 'carreira', 'estudos'] as const;
export const DAILY_MINUTES = [5, 10, 15, 20] as const;
export const WEEKLY_DAYS = [3, 5, 7] as const;
export type Level = (typeof LEVELS)[number];
export type Goal = (typeof GOALS)[number];
export type OnboardingState = {
  step: number;
  answers: number[];
  skipPlacement: boolean;
  level: Level | null;
  goal: Goal | null;
  minutes: number | null;
  days: number | null;
  policyVersion: string;
  termsAccepted: boolean;
  metricsOptIn: boolean;
  acceptedAt: string | null;
  completed: boolean;
};
export function blankState(): OnboardingState {
  return {
    step: 0,
    answers: QUESTIONS.map(() => -1),
    skipPlacement: false,
    level: null,
    goal: null,
    minutes: null,
    days: null,
    policyVersion: POLICY_VERSION,
    termsAccepted: false,
    metricsOptIn: false,
    acceptedAt: null,
    completed: false,
  };
}
export function calculatePlacement(answers: number[], skipped: boolean) {
  if (
    skipped ||
    answers.length !== QUESTIONS.length ||
    answers.some((a) => !Number.isInteger(a) || a < 0 || a > 2)
  )
    return null;
  const score = QUESTIONS.reduce(
    (n, q, i) => n + Number(q.correct === answers[i]),
    0,
  );
  return {
    score,
    total: QUESTIONS.length,
    suggestedLevel: (score >= 5 ? 'A1_REVISAO' : 'A1_INICIO') as Level,
  };
}
export const publicQuestions = () =>
  QUESTIONS.map(({ id, prompt, options }) => ({ id, prompt, options }));
