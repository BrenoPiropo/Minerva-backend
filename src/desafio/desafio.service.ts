import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DesafioDiario } from '../entities/desafio.entity';
import { UsuarioDesafio } from '../entities/usuario-desafio.entity';
import { UsuarioService } from '../usuario/usuario.service';

@Injectable()
export class DesafioService {
  constructor(
    @InjectRepository(DesafioDiario)
    private desafioRepository: Repository<DesafioDiario>,
    @InjectRepository(UsuarioDesafio)
    private usuarioDesafioRepository: Repository<UsuarioDesafio>,
    private usuarioService: UsuarioService,
  ) {}

  /**
   * Garante a existência de desafios padrões no catálogo.
   */
  async seedDesafiosDefault(): Promise<DesafioDiario[]> {
    const listaDefault = [
      {
        titulo: 'Primeiros Passos do Dia',
        descricao: 'Acerte 3 palavras de vocabulário hoje.',
        xp_recompensa: 30,
        objetivo_quantidade: 3,
        tipo: 'acertos' as const,
      },
      {
        titulo: 'Foco e Dedicação',
        descricao: 'Alcance 50 XP em exercícios hoje.',
        xp_recompensa: 50,
        objetivo_quantidade: 50,
        tipo: 'xp' as const,
      },
      {
        titulo: 'Mestre da Memória',
        descricao: 'Complete 5 revisões de palavras com sucesso.',
        xp_recompensa: 40,
        objetivo_quantidade: 5,
        tipo: 'revisoes' as const,
      },
    ];

    for (const item of listaDefault) {
      const exist = await this.desafioRepository.findOneBy({ titulo: item.titulo });
      if (!exist) {
        await this.desafioRepository.save(this.desafioRepository.create(item));
      }
    }

    return await this.desafioRepository.find();
  }

  /**
   * Busca os desafios do dia para o usuário logado.
   */
  async getDesafiosDoDia(usuarioId: number) {
    const hojeStr = new Date().toISOString().split('T')[0];
    const desafiosCatalogo = await this.seedDesafiosDefault();

    const desafiosDoUsuario = [];

    for (const desafio of desafiosCatalogo) {
      let ud = await this.usuarioDesafioRepository.findOne({
        where: {
          usuario: { id_usuario: usuarioId },
          desafio: { id_desafio: desafio.id_desafio },
          data_desafio: hojeStr,
        },
        relations: ['desafio'],
      });

      if (!ud) {
        ud = this.usuarioDesafioRepository.create({
          usuario: { id_usuario: usuarioId } as any,
          desafio: desafio,
          progresso_atual: 0,
          concluido: false,
          resgatado: false,
          data_desafio: hojeStr,
        });
        await this.usuarioDesafioRepository.save(ud);
      }

      desafiosDoUsuario.push(ud);
    }

    return desafiosDoUsuario;
  }

  /**
   * Atualiza o progresso dos desafios do dia.
   */
  async incrementarProgresso(usuarioId: number, tipo: 'acertos' | 'revisoes' | 'xp', quantidade: number = 1) {
    const hojeStr = new Date().toISOString().split('T')[0];
    const desafiosDoDia = await this.getDesafiosDoDia(usuarioId);

    for (const ud of desafiosDoDia) {
      if (!ud.concluido && ud.desafio.tipo === tipo) {
        ud.progresso_atual += quantidade;
        if (ud.progresso_atual >= ud.desafio.objetivo_quantidade) {
          ud.progresso_atual = ud.desafio.objetivo_quantidade;
          ud.concluido = true;
        }
        await this.usuarioDesafioRepository.save(ud);
      }
    }
  }

  /**
   * Resgata a recompensa em XP de um desafio concluído.
   */
  async resgatarRecompensa(usuarioId: number, idUsuarioDesafio: number) {
    const ud = await this.usuarioDesafioRepository.findOne({
      where: {
        id_usuario_desafio: idUsuarioDesafio,
        usuario: { id_usuario: usuarioId },
      },
      relations: ['desafio'],
    });

    if (!ud) {
      throw new NotFoundException('Desafio não encontrado para este usuário.');
    }

    if (!ud.concluido) {
      throw new BadRequestException('O desafio ainda não foi concluído.');
    }

    if (ud.resgatado) {
      throw new BadRequestException('A recompensa deste desafio já foi resgatada.');
    }

    ud.resgatado = true;
    await this.usuarioDesafioRepository.save(ud);

    // Concede o XP bônus ao usuário
    const usuarioAtualizado = await this.usuarioService.ganharXp(usuarioId, ud.desafio.xp_recompensa);

    return {
      message: `Recompensa de +${ud.desafio.xp_recompensa} XP resgatada com sucesso!`,
      xp_recompensa: ud.desafio.xp_recompensa,
      usuario: usuarioAtualizado,
    };
  }
}
