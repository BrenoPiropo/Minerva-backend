import { Injectable, BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from '../entities/usuario.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private usuarioRepository: Repository<Usuario>,
  ) {}

  /**
   * Cria um novo utilizador verificando se o e-mail já existe.
   */
  async create(createUsuarioDto: CreateUsuarioDto): Promise<Usuario> {
    const usuarioExistente = await this.usuarioRepository.findOneBy({ 
      email: createUsuarioDto.email 
    });

    if (usuarioExistente) {
      throw new BadRequestException('Este e-mail já está em uso no Minerva.');
    }

    // Criamos o utilizador com valores iniciais
    const novoUsuario = this.usuarioRepository.create({
      ...createUsuarioDto,
      xp_total: 0,
      nivel: '1', // Começa no nível 1
    });

    return await this.usuarioRepository.save(novoUsuario);
  }

  /**
   * Procura o ranking dos 10 melhores utilizadores por XP.
   */
  async getRanking(): Promise<Usuario[]> {
    return await this.usuarioRepository.find({
      order: { xp_total: 'DESC' },
      take: 10,
    });
  }

  /**
   * Método fundamental para a integração: Adiciona XP e calcula o Nível.
   * Chamado pelo StatusService quando o utilizador acerta uma palavra.
   */
  async ganharXp(id: number, quantidade: number) {
    const usuario = await this.usuarioRepository.findOneBy({ id_usuario: id });

    if (!usuario) {
      throw new NotFoundException('Utilizador não encontrado para atribuir XP.');
    }

    // Incrementa o XP
    usuario.xp_total += quantidade;

    // Lógica de Nível: Cada 100 pontos de XP o utilizador sobe de nível
    // Ex: 150 XP -> Nível 2 | 250 XP -> Nível 3
    const novoNivelCalculado = Math.floor(usuario.xp_total / 100) + 1;
    usuario.nivel = novoNivelCalculado.toString();

    // Guarda a atualização no MySQL
    return await this.usuarioRepository.save(usuario);
  }

  /**
   * Procura um utilizador específico pelo ID.
   */
async findOne(id: number): Promise<Usuario> {
  // Verifique se aqui está id_usuario (com underline) para bater com sua Entity
  const usuario = await this.usuarioRepository.findOneBy({ id_usuario: id });
  
  if (!usuario) {
    throw new NotFoundException(`Usuário ${id} não encontrado no Minerva.`);
  }
  return usuario;
}
// Adicione este método ao seu UsuarioService
async login(email: string, senha: string) {
  const usuario = await this.usuarioRepository.findOneBy({ email });

  if (!usuario || usuario.senha !== senha) {
    throw new UnauthorizedException('E-mail ou senha incorretos.');
  }

  return usuario; // Retorna o perfil completo para o Front-end
}
}