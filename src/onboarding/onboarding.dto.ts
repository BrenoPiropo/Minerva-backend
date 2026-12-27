import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  DAILY_MINUTES,
  GOALS,
  LEVELS,
  QUESTIONS,
  WEEKLY_DAYS,
  Goal,
  Level,
} from './onboarding.model';

export class SaveOnboardingDto {
  @IsInt()
  @Min(0)
  @Max(2)
  step: number;

  @IsArray()
  @ArrayMinSize(QUESTIONS.length)
  @ArrayMaxSize(QUESTIONS.length)
  @IsInt({ each: true })
  @Min(-1, { each: true })
  @Max(2, { each: true })
  answers: number[];

  // Unknown metadata prevents implicit boolean conversion; IsBoolean validates raw JSON.
  @IsBoolean()
  skipPlacement: unknown;

  @IsOptional()
  @IsIn(LEVELS)
  level?: Level | null;

  @IsOptional()
  @IsIn(GOALS)
  goal?: Goal | null;

  @IsOptional()
  @IsIn(DAILY_MINUTES)
  minutes?: number | null;

  @IsOptional()
  @IsIn(WEEKLY_DAYS)
  days?: number | null;

  @IsString()
  policyVersion: string;

  @IsBoolean()
  termsAccepted: unknown;

  @IsBoolean()
  metricsOptIn: unknown;

  @IsBoolean()
  complete: unknown;
}
