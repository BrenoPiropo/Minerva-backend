import { calculatePlacement, publicQuestions } from './onboarding.model';
describe('deterministic placement', () => {
  it('scores exact answers and threshold without awarding XP', () => {
    expect(calculatePlacement([0, 1, 2, 0, 1, 2], false)).toEqual({
      score: 6,
      total: 6,
      suggestedLevel: 'A1_REVISAO',
    });
    expect(calculatePlacement([0, 1, 2, 0, 1, 0], false)?.suggestedLevel).toBe(
      'A1_REVISAO',
    );
    expect(calculatePlacement([0, 1, 2, 0, 0, 0], false)?.suggestedLevel).toBe(
      'A1_INICIO',
    );
    expect(calculatePlacement([1, 0, 0, 1, 0, 0], false)?.score).toBe(0);
  });
  it('returns no result for skipped or incomplete sessions', () => {
    expect(calculatePlacement([0, 1, 2, 0, 1, 2], true)).toBeNull();
    expect(calculatePlacement([0, 1, 2, -1, 1, 2], false)).toBeNull();
    expect(calculatePlacement([0], false)).toBeNull();
    expect(publicQuestions().every((q) => !('correct' in q))).toBe(true);
  });
});
