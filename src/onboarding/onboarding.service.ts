import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsuarioOnboarding } from '../entities/usuario-onboarding.entity';
import { SaveOnboardingDto } from './onboarding.dto';
import {
  blankState,
  calculatePlacement,
  OnboardingState,
  POLICY_VERSION,
  publicQuestions,
} from './onboarding.model';

@Injectable()
export class OnboardingService {
  constructor(
    @InjectRepository(UsuarioOnboarding)
    private readonly repository: Repository<UsuarioOnboarding>,
  ) {}

  private response(state: OnboardingState) {
    return {
      state,
      questions: publicQuestions(),
      placement: calculatePlacement(state.answers, state.skipPlacement),
      policyVersion: POLICY_VERSION,
    };
  }

  async get(id: number) {
    const row = await this.repository.findOneBy({ id_usuario: id });
    return this.response(row?.state ?? blankState());
  }

  async save(id: number, dto: SaveOnboardingDto) {
    if (dto.policyVersion !== POLICY_VERSION)
      throw new ConflictException(
        'O aviso de privacidade foi atualizado. Reabra a configuração.',
      );
    const previous = (await this.repository.findOneBy({ id_usuario: id }))
      ?.state;
    const completed = Boolean(previous?.completed || dto.complete);
    const placement = calculatePlacement(
      dto.answers,
      Boolean(dto.skipPlacement),
    );
    if ((dto.step > 0 || completed) && !dto.termsAccepted)
      throw new BadRequestException(
        'Leia e confirme os termos para continuar.',
      );
    if ((dto.step === 2 || completed) && !dto.skipPlacement && !placement)
      throw new BadRequestException(
        'Responda todas as questões ou pule o teste.',
      );
    if (completed && (!dto.level || !dto.goal || !dto.minutes || !dto.days))
      throw new BadRequestException(
        'Escolha o nível, objetivo, minutos e frequência.',
      );
    const state: OnboardingState = {
      step: completed ? 2 : dto.step,
      answers: dto.skipPlacement ? blankState().answers : [...dto.answers],
      skipPlacement: Boolean(dto.skipPlacement),
      level: dto.level ?? null,
      goal: dto.goal ?? null,
      minutes: dto.minutes ?? null,
      days: dto.days ?? null,
      policyVersion: POLICY_VERSION,
      termsAccepted: Boolean(dto.termsAccepted),
      metricsOptIn: Boolean(dto.metricsOptIn),
      acceptedAt: dto.termsAccepted
        ? previous?.policyVersion === POLICY_VERSION
          ? (previous.acceptedAt ?? new Date().toISOString())
          : new Date().toISOString()
        : null,
      completed,
    };
    await this.repository.upsert({ id_usuario: id, state }, ['id_usuario']);
    return this.response(state);
  }
}
