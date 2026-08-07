import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsuarioWordStatus } from '../entities/status.entity';
import { UpdateStatusDto } from './dto/update-status.dto';
import { UsuarioService } from '../usuario/usuario.service';
import { DesafioService } from '../desafio/desafio.service';

@Injectable()
export class StatusService {
  constructor(
    @InjectRepository(UsuarioWordStatus)
    private statusRepository: Repository<UsuarioWordStatus>,
    private usuarioService: UsuarioService,
    private desafioService: DesafioService,
  ) {}

  /**
   * Atualiza o progresso do usuário em relação a uma palavra, calcula a ofensiva e atualiza desafios do dia.
   */
  async atualizarProgresso(dto: UpdateStatusDto) {
    const { id_usuario, id_word, tipo } = dto;

    let status = await this.statusRepository.findOne({
      where: {
        usuario: { id_usuario: id_usuario },
        word: { idWord: id_word },
      },
    });

    if (!status) {
      status = this.statusRepository.create({
        usuario: { id_usuario: id_usuario } as any,
        word: { idWord: id_word } as any,
        acertos: 0,
        erros: 0,
        status_revisao: 0,
      });
    }

    if (tipo === 'acerto') {
      status.acertos += 1;
      status.status_revisao = 0;
      await this.usuarioService.ganharXp(id_usuario, 10);

      // Incrementa progresso dos desafios diários
      await this.desafioService.incrementarProgresso(id_usuario, 'acertos', 1);
      await this.desafioService.incrementarProgresso(id_usuario, 'xp', 10);
    } else {
      status.erros += 1;
      status.status_revisao = 1;
    }

    // Registra a atividade no motor de Ofensiva (Streak)
    await this.usuarioService.registrarAtividade(id_usuario);

    return await this.statusRepository.save(status);
  }

  /**
   * Filtra palavras que o usuário errou e precisa revisar (status_revisao = 1)
   */
  async getPalavrasParaRevisao(usuarioId: number) {
    return await this.statusRepository.find({
      where: {
        usuario: { id_usuario: usuarioId },
        status_revisao: 1,
      },
      relations: ['word'],
      order: { id_status: 'DESC' },
    });
  }
}