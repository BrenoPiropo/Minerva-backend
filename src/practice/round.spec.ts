import { applyAction, matches, newRound, nextReview, publicRound, tilesFor } from './round';
describe('MN10-034–041 practice rules', () => {
  it('accepts explicit translation variants and normalized accents', () => {
    expect(matches(' AMIGA ', 'Amigo(a)')).toBe(true);
    expect(matches('agua', 'Água')).toBe(true);
    expect(matches('hora', 'Tempo / Hora')).toBe(true);
    expect(matches('amigoa', 'Amigo(a)')).toBe(false);
  });
  it('hides the answer and preserves the real word ID', () => {
    const round = newRound('vocabulary', { targetId: 'word-42', wordId: 42, prompt: 'Book', answer: 'Livro' });
    expect(publicRound('r', round)).not.toHaveProperty('answer');
    const won = applyAction(round, 0, 'answer', 'livro');
    expect(won).toMatchObject({ wordId: 42, attempts: 1, correct: 1, status: 'won' });
    expect(applyAction(won, 0, 'answer', 'livro')).toBe(won);
    expect(() => applyAction(won, 1, 'answer', 'livro')).toThrow();
  });
  it('counts distinct letters and ends after six wrong guesses', () => {
    let round = newRound('hangman', { targetId: 'word-17', prompt: 'Fruit', answer: 'banana' });
    round = applyAction(round, 0, 'guess', 'a');
    expect(publicRound('r', round)).toMatchObject({ mask: '_ a _ a _ a', remaining: 6 });
    expect(() => applyAction(round, 1, 'guess', 'a')).toThrow();
    expect(() => applyAction(round, 1, 'guess', '12')).toThrow();
    for (const letter of 'cdefgh') round = applyAction(round, round.sequence, 'guess', letter);
    expect(round).toMatchObject({ status: 'lost', attempts: 7, correct: 0 });
    expect(publicRound('r', round)).toMatchObject({ remaining: 0, answer: 'banana' });
  });
  it('wins hangman only when every distinct letter is uncovered', () => {
    let round = newRound('hangman', { targetId: 'word-17', prompt: 'Fruit', answer: 'banana' });
    for (const letter of 'ban') round = applyAction(round, round.sequence, 'guess', letter);
    expect(round).toMatchObject({ status: 'won', correct: 1, attempts: 3 });
  });
  it('uses separate IDs for repeated letters and avoids unchanged shuffles', () => {
    const tiles = tilesFor('banana', () => 0.999);
    expect(new Set(tiles.map(t => t.id)).size).toBe(6);
    expect(tiles.map(t => t.letter).join('')).not.toBe('banana');
    const round = newRound('scramble', { targetId: 'word-1', prompt: 'Fruit', answer: 'banana' });
    expect(() => applyAction(round, 0, 'answer', '0,1,2,2,4,5')).toThrow();
    const available = [...round.tiles!];
    const ordered = [...round.answer].map(letter => available.splice(available.findIndex(t => t.letter === letter), 1)[0].id).join(',');
    expect(applyAction(round, 0, 'answer', ordered).status).toBe('won');
  });
  it('keeps charades separate and normalizes answers', () => {
    const round = newRound('charade', { targetId: 'charade-01', prompt: 'What tells time?', answer: 'clock / a clock' });
    expect(applyAction(round, 0, 'answer', ' A CLOCK ')).toMatchObject({ status: 'won', correct: 1, targetId: 'charade-01' });
    expect(round.wordId).toBeUndefined();
  });
  it.each(['skip', 'cancel'] as const)('does not reward %s', action => {
    const round = newRound('review', { targetId: 'word-4', prompt: 'Book', answer: 'Livro' });
    const result = applyAction(round, 0, action);
    expect(result).toMatchObject({ attempts: 0, correct: 0, xp: 0 });
    expect(result.nextReviewAt).toBeUndefined();
  });
  it('schedules review progressively and resets on failure', () => {
    const now = new Date('2026-12-26T00:00:00Z');
    expect(nextReview(0, true, now)).toEqual({stage:1,date:new Date('2026-12-27T00:00:00Z')});
    expect(nextReview(1, true, now).date.toISOString()).toBe('2026-12-29T00:00:00.000Z');
    expect(nextReview(4, true, now).stage).toBe(4);
    expect(nextReview(4, false, now)).toEqual({stage:0,date:new Date('2026-12-26T00:10:00Z')});
  });
});
