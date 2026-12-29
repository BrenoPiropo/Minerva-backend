import { BadRequestException, ConflictException } from '@nestjs/common';

import { gameActivities, gameAction, publicGame, GameState } from './games';
export const activities = ['vocabulary', 'review', 'hangman', 'charade', 'scramble', ...gameActivities] as const;
export type Activity = typeof activities[number];
export type Action = 'answer' | 'guess' | 'skip' | 'cancel' | 'flip' | 'flipPair' | 'finish';
export type Round = {
  activity: Activity; targetId: string; wordId?: number; prompt: string; answer: string;
  example?: string; hint?: string; tiles?: { id: number; letter: string }[];
  guesses: string[]; attempts: number; correct: number; xp: number; sequence: number;
  status: 'active' | 'won' | 'lost' | 'skipped' | 'cancelled';
  last?: { action: Action; value: string }; nextReviewAt?: string; game?: GameState;
};
export function normalize(value: string) {
  return value.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
}
export function matches(input: string, target: string) {
  const normalized = normalize(input);
  return normalized !== '' && normalize(target).split(/[/,]|\bou\b|\bor\b/).some(raw => {
    const part = raw.trim();
    return [part, part.replace(/\([^)]*\)/g, '').trim(), part.replace(/([a-z]+)\(([aos])\)/g, (_, word: string, suffix: string) => suffix === 's' ? word + 's' : /[ao]$/.test(word) ? word.slice(0, -1) + suffix : word + suffix)].includes(normalized);
  });
}
export function tilesFor(word: string, random = Math.random) {
  const tiles = [...word].map((letter, id) => ({ letter, id }));
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  if (tiles.map(t => t.letter).join('') === word) {
    const j = tiles.findIndex(t => t.letter !== tiles[0].letter);
    if (j > 0) [tiles[0], tiles[j]] = [tiles[j], tiles[0]];
  }
  return tiles.map((tile, id) => ({ ...tile, id }));
}
export function newRound(activity: Activity, target: Pick<Round, 'targetId'|'wordId'|'prompt'|'answer'|'example'|'hint'>): Round {
  return { ...target, activity, guesses: [], attempts: 0, correct: 0, xp: 0, sequence: 0, status: 'active', ...(activity === 'scramble' ? { tiles: tilesFor(target.answer) } : {}) };
}
export function applyAction(current: Round, seq: number, action: Action, value = '', now = Date.now()): Round {
  if (seq === current.sequence - 1 && current.last?.action === action && current.last.value === value) return current;
  if (seq !== current.sequence || current.status !== 'active') throw new ConflictException('Rodada encerrada ou desatualizada.');
  const round: Round = { ...current, guesses: [...current.guesses], sequence: seq + 1, last: { action, value } };
  if (round.game && action === 'skip' && ['sentence','gap','listening'].includes(round.activity)) return gameAction(round, action, value, now);
  if (action === 'cancel' || action === 'skip') {
    round.status = action === 'cancel' ? 'cancelled' : 'skipped';
    return round;
  }
  if (round.game) return gameAction(round, action, value, now);
  if (round.activity === 'hangman') {
    const letter = normalize(value);
    if (action !== 'guess' || !/^[a-z]$/.test(letter) || round.guesses.includes(letter)) throw new BadRequestException('Escolha uma letra ainda não utilizada.');
    round.guesses.push(letter); round.attempts++;
    if ([...round.answer].every(c => round.guesses.includes(c))) round.status = 'won';
    else if (round.guesses.filter(c => !round.answer.includes(c)).length >= 6) round.status = 'lost';
  } else {
    if (action !== 'answer' || !value.trim()) throw new BadRequestException('Informe uma resposta.');
    let answer = value;
    if (round.activity === 'scramble') {
      const ids = value.split(',').map(Number);
      const tiles = round.tiles!;
      if (!/^\d+(,\d+)*$/.test(value) || ids.length !== tiles.length || new Set(ids).size !== tiles.length || ids.some(id => !tiles.some(t => t.id === id))) throw new BadRequestException('Use todas as letras uma única vez.');
      answer = ids.map(id => tiles.find(t => t.id === id)!.letter).join('');
    }
    round.attempts++;
    if (matches(answer, round.answer)) round.status = 'won';
    else if (round.attempts >= (['vocabulary', 'review'].includes(round.activity) ? 1 : 3)) round.status = 'lost';
  }
  if (round.status === 'won') round.correct = 1;
  return round;
}
export function publicRound(id: string, round: Round) {
  const { answer, last: _last, wordId: _wordId, game: _game, ...safe } = round;
  return { id, ...safe, ...(round.game ? { game: publicGame(round) } : {}),
    ...(round.activity === 'hangman' ? { mask: [...answer].map(c => round.guesses.includes(c) ? c : '_').join(' '), remaining: 6 - round.guesses.filter(c => !answer.includes(c)).length } : {}),
    ...(!round.game && round.status !== 'active' && round.status !== 'cancelled' ? { answer } : {}) };
}
export function nextReview(stage: number, correct: boolean, now: Date) {
  const days = [1, 3, 7, 14];
  const previous = Math.min(Math.max(stage, 0), days.length);
  return { stage: correct ? Math.min(previous + 1, days.length) : 0,
    date: new Date(now.getTime() + (correct ? days[Math.min(previous, days.length - 1)] * 86400000 : 600000)) };
}
