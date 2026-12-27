import { IsInt, IsString, Matches, Max, Min } from 'class-validator';
export class AnswerLessonDto {
  @IsString() @Matches(/^a1-u\d{2}-l\d{2}-q\d{2}$/) questionId: string;
  @IsInt() @Min(0) @Max(2) option: number;
}
