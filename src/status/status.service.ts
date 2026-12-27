import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsuarioWordStatus } from '../entities/status.entity';
import { dueWhere } from '../practice/practice.service';

@Injectable()
export class StatusService {
  constructor(
    @InjectRepository(UsuarioWordStatus)
    private statusRepository: Repository<UsuarioWordStatus>,
  ) {}

  async getPalavrasParaRevisao(usuarioId: number) {
    return this.statusRepository.find({
      where: dueWhere(usuarioId),
      relations: ['word'],
      order: { nextReviewAt: 'ASC', id_status: 'ASC' },
    });
  }
}