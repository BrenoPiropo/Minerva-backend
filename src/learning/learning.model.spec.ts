import {reviewQuestions,answerReview} from './learning.model';
import { CATALOG_VERSION, LESSONS, UNITS } from './catalog';
import {
  answerLesson,
  catalogState,
  emptyLearning,
  lessonDetail,
} from './learning.model';

describe('A1 learning catalog and deterministic progression', () => {
  it('contains 4 units, 12 lessons and 48 unique reviewed questions with stable IDs', () => {
    expect(UNITS).toHaveLength(4);
    expect(LESSONS).toHaveLength(12);
    const questions = LESSONS.flatMap((l) => l.questions);
    expect(questions).toHaveLength(48);
    expect(new Set(questions.map((q) => q.id)).size).toBe(48);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(12);
    for (const q of questions) {
      expect(q.options).toHaveLength(3);
      expect(new Set(q.options).size).toBe(3);
      expect(q.options[q.correct]).toBeTruthy();
      expect(q.explanation).toBeTruthy();
      expect(q.audio).toBeTruthy();
    }
  });
  it('locks future lessons and never leaks answers before a submission', () => {
    const state = emptyLearning();
    const catalog = catalogState(state);
    expect(catalog.version).toBe(CATALOG_VERSION);
    expect(catalog.completed).toBe(0);
    expect(catalog.next.id).toBe(LESSONS[0].id);
    const current = lessonDetail(state, LESSONS[0].id);
    expect(current.question).not.toHaveProperty('correct');
    expect(current.question).not.toHaveProperty('explanation');
    expect(() => lessonDetail(state, LESSONS[1].id)).toThrow('Conclua');
  });
  it('records wrong and right answers, resumes next question and retries idempotently', () => {
    const state = emptyLearning();
    const l = LESSONS[0];
    const q = l.questions[0];
    const first = answerLesson(state, l.id, q.id, (q.correct + 1) % 3);
    expect(first.feedback.correct).toBe(false);
    expect(first.lesson.answered).toBe(1);
    expect(first.question.id).toBe(l.questions[1].id);
    expect(
      answerLesson(state, l.id, q.id, (q.correct + 1) % 3).lesson.answered,
    ).toBe(1);
    expect(() => answerLesson(state, l.id, q.id, q.correct)).toThrow(
      'já foi respondida',
    );
    expect(() => answerLesson(state, l.id, l.questions[2].id, 0)).toThrow(
      'questão atual',
    );
    expect(lessonDetail(state, l.id).question.id).toBe(l.questions[1].id);
  });
  it('unlocks sequentially only after all questions are persisted, and isolates accounts', () => {
    const state = emptyLearning(),
      other = emptyLearning();
    const l = LESSONS[0];
    for (const q of l.questions) answerLesson(state, l.id, q.id, q.correct);
    expect(lessonDetail(state, l.id)).toMatchObject({
      lesson: { status: 'completed', correct: 4 },
      question: null,
    });
    expect(catalogState(state)).toMatchObject({
      completed: 1,
      total: 12,
      next: { id: LESSONS[1].id },
    });
    expect(catalogState(state).units[0].completed).toBe(1);
    expect(catalogState(other).completed).toBe(0);
    expect(() =>
      answerLesson(other, LESSONS[1].id, LESSONS[1].questions[0].id, 0),
    ).toThrow();
  });
  it('does not falsely complete all lessons until every question was registered', () => {
    const state = emptyLearning();
    for (const l of LESSONS)
      for (const q of l.questions) answerLesson(state, l.id, q.id, q.correct);
    expect(catalogState(state)).toMatchObject({
      completed: 12,
      total: 12,
      next: null,
    });
  });
});

describe('Account lesson review',()=>{
  it('reviews only originally incorrect questions without changing original progress',()=>{
    const state=emptyLearning();
    const lesson=LESSONS[0],q=lesson.questions[0];
    const wrong=(q.correct+1)%3;
    answerLesson(state,lesson.id,q.id,wrong);
    expect(reviewQuestions(state)).toEqual([expect.objectContaining({id:q.id,options:q.options})]);
    expect(reviewQuestions(state)[0]).not.toHaveProperty('correct');
    expect(()=>answerReview(emptyLearning(),q.id,q.correct)).toThrow();
    expect(answerReview(state,q.id,wrong).correct).toBe(false);
    expect(reviewQuestions(state)).toHaveLength(1);
    expect(answerReview(state,q.id,q.correct).correct).toBe(true);
    expect(reviewQuestions(state)).toEqual([]);
    expect(state.lessons[lesson.id][0].correct).toBe(false);
  });
});