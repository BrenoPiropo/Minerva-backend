import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsuarioWordStatus } from '../entities/status.entity';
import { UpdateStatusDto } from './dto/update-status.dto';
import { UsuarioService } from '../usuario/usuario.service';

@Injectable()
export class StatusService {
  constructor(
    @InjectRepository(UsuarioWordStatus)
    private statusRepository: Repository<UsuarioWordStatus>,
    private usuarioService: UsuarioService,
  ) {}

  /**
   * Esta função é o "motor" do Minerva. 
   * Ela decide se a palavra deve ser revisada ou não no futuro.
   */
  async atualizarProgresso(dto: UpdateStatusDto) {
    const { id_usuario, id_word, tipo } = dto;

    // 1. Localiza o registro de progresso desse usuário com essa palavra
    let status = await this.statusRepository.findOne({
      where: {
        usuario: { id_usuario: id_usuario },
        word: { idWord: id_word },
      },
    });

    // 2. Se não existir (primeira vez que o usuário interage com a palavra), cria o registro
    if (!status) {
      status = this.statusRepository.create({
        usuario: { id_usuario: id_usuario } as any,
        word: { idWord: id_word } as any,
        acertos: 0,
        erros: 0,
        status_revisao: 0,
      });
    }

    // 3. A Lógica de Revisão:
    if (tipo === 'acerto') {
      status.acertos += 1;
      
      // REGRA DE OURO: Se acertou, a palavra NÃO deve mais aparecer na revisão
      status.status_revisao = 0; 

      // Opcional: Dar XP ao usuário pelo acerto
      await this.usuarioService.ganharXp(id_usuario, 10);
    } else {
      status.erros += 1;
      
      // Se errou, a palavra DEVE aparecer na tela de revisão
      status.status_revisao = 1; 
    }

    // 4. Salva no MySQL
    return await this.statusRepository.save(status);
  }

  /**
   * Filtra apenas o que o usuário errou e ainda não "limpou" (status_revisao = 1)
   */
  async getPalavrasParaRevisao(usuarioId: number) {
    return await this.statusRepository.find({
      where: {
        usuario: { id_usuario: usuarioId },
        status_revisao: 1, // <--- Aqui é o filtro que a tela de Review usa
      },
      relations: ['word'],
      order: { id_status: 'DESC' } // Mostra os erros mais recentes primeiro
    });
  }
}