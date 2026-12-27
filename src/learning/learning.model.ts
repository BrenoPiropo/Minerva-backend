import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  CATALOG_VERSION,
  LESSONS,
  Lesson,
  UNITS,
  publicQuestion,
} from './catalog';
export type AnswerRecord = {
  questionId: string;
  option: number;
  correct: boolean;
};
export type LearningState = {
  version: string;
  lessons: Record<string, AnswerRecord[]>;
  reviewed?: Record<string, true>;
};
export const emptyLearning = (): LearningState => ({
  version: CATALOG_VERSION,
  lessons: {},
});
const history = (state: LearningState, lesson: Lesson) =>
  state.lessons[lesson.id] ?? [];
const completed = (state: LearningState, lesson: Lesson) =>
  history(state, lesson).length === lesson.questions.length;
export function lessonState(state: LearningState, lesson: Lesson) {
  const index = LESSONS.indexOf(lesson);
  const answers = history(state, lesson);
  return {
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    skill: lesson.skill,
    difficulty: lesson.difficulty,
    total: lesson.questions.length,
    answered: answers.length,
    correct: answers.filter((a) => a.correct).length,
    status: completed(state, lesson)
      ? 'completed'
      : answers.length
        ? 'in_progress'
        : index === 0 || completed(state, LESSONS[index - 1])
          ? 'available'
          : 'locked',
  };
}
export function catalogState(state: LearningState) {
  const units = UNITS.map((unit) => {
    const lessons = unit.lessons.map((l) => lessonState(state, l));
    return {
      id: unit.id,
      title: unit.title,
      category: unit.category,
      lessons,
      completed: lessons.filter((l) => l.status === 'completed').length,
      total: lessons.length,
    };
  });
  const all = units.flatMap((u) => u.lessons);
  return {
    version: CATALOG_VERSION,
    level: 'A1',
    units,
    completed: all.filter((l) => l.status === 'completed').length,
    total: all.length,
    next:
      all.find((l) => l.status === 'in_progress' || l.status === 'available') ??
      null,
  };
}
export function findLesson(id: string) {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) throw new NotFoundException('Lição não encontrada.');
  return lesson;
}
export function lessonDetail(state: LearningState, id: string) {
  const lesson = findLesson(id);
  const summary = lessonState(state, lesson);
  if (summary.status === 'locked')
    throw new ForbiddenException('Conclua a lição anterior primeiro.');
  const question = lesson.questions[summary.answered];
  return {
    version: CATALOG_VERSION,
    lesson: summary,
    question: question ? publicQuestion(question) : null,
  };
}
export function answerLesson(
  state: LearningState,
  id: string,
  questionId: string,
  option: number,
) {
  const lesson = findLesson(id);
  const before = lessonDetail(state, id);
  const record = history(state, lesson);
  const question = lesson.questions.find((q) => q.id === questionId);
  if (
    !question ||
    !Number.isInteger(option) ||
    option < 0 ||
    option >= question.options.length
  )
    throw new BadRequestException('Resposta inválida.');
  const existing = record.find((a) => a.questionId === questionId);
  if (existing && existing.option !== option)
    throw new ConflictException(
      'Esta questão já foi respondida. Atualize a lição.',
    );
  if (!existing) {
    if (before.question?.id !== questionId)
      throw new ConflictException('Responda a questão atual primeiro.');
    state.lessons[id] = [
      ...record,
      { questionId, option, correct: option === question.correct },
    ];
  }
  return {
    ...lessonDetail(state, id),
    feedback: {
      questionId,
      selected: option,
      correct: option === question.correct,
      answer: question.options[question.correct],
      explanation: question.explanation,
      audio: question.audio,
    },
  };
}

export function reviewQuestions(state:LearningState){
  return LESSONS.flatMap(lesson=>lesson.questions.filter(q=>
    history(state,lesson).some(a=>a.questionId===q.id&&!a.correct)&&!state.reviewed?.[q.id]
  ).map(q=>({...publicQuestion(q),lessonTitle:lesson.title})));
}
export function answerReview(state:LearningState,questionId:string,option:number){
  const lesson=LESSONS.find(l=>l.questions.some(q=>q.id===questionId));
  const question=lesson?.questions.find(q=>q.id===questionId);
  if(!lesson||!question||!history(state,lesson).some(a=>a.questionId===questionId&&!a.correct))
    throw new NotFoundException('Questão de revisão não encontrada.');
  if(!Number.isInteger(option)||option<0||option>=question.options.length)throw new BadRequestException('Resposta inválida.');
  const correct=option===question.correct;
  if(correct)state.reviewed={...state.reviewed,[questionId]:true};
  return {questionId,correct,answer:question.options[question.correct],explanation:question.explanation,audio:question.audio};
}