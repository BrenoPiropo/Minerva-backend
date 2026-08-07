import { Injectable, BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Usuario } from '../entities/usuario.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private usuarioRepository: Repository<Usuario>,
  ) {}

  /**
   * Cria um novo utilizador verificando se o e-mail já existe e criptografando a senha.
   */
  async create(createUsuarioDto: CreateUsuarioDto): Promise<Usuario> {
    const usuarioExistente = await this.findByEmail(createUsuarioDto.email);

    if (usuarioExistente) {
      throw new BadRequestException('Este e-mail já está em uso no Minerva.');
    }

    const hashedPassword = await bcrypt.hash(createUsuarioDto.senha, 10);

    const novoUsuario = this.usuarioRepository.create({
      ...createUsuarioDto,
      senha: hashedPassword,
      xp_total: 0,
      nivel: '1',
      ofensiva_atual: 0,
      maior_ofensiva: 0,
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
   * Adiciona XP e calcula o Nível.
   */
  async ganharXp(id: number, quantidade: number) {
    const usuario = await this.findOne(id);

    usuario.xp_total += quantidade;
    const novoNivelCalculado = Math.floor(usuario.xp_total / 100) + 1;
    usuario.nivel = novoNivelCalculado.toString();

    return await this.usuarioRepository.save(usuario);
  }

  /**
   * Atualiza o sistema de Ofensiva (Streak estilo Duolingo).
   */
  async registrarAtividade(id: number): Promise<Usuario> {
    const usuario = await this.findOne(id);

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    if (!usuario.ultima_atividade) {
      usuario.ofensiva_atual = 1;
      usuario.maior_ofensiva = Math.max(usuario.maior_ofensiva, 1);
    } else {
      const ultima = new Date(usuario.ultima_atividade);
      ultima.setHours(0, 0, 0, 0);

      const diffTime = Math.abs(hoje.getTime() - ultima.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // Estudou no dia consecutivo seguinte -> Incrementa a ofensiva
        usuario.ofensiva_atual += 1;
        if (usuario.ofensiva_atual > usuario.maior_ofensiva) {
          usuario.maior_ofensiva = usuario.ofensiva_atual;
        }
      } else if (diffDays > 1) {
        // Ficou mais de 1 dia sem estudar -> Reseta a ofensiva para 1
        usuario.ofensiva_atual = 1;
      }
      // Se diffDays === 0 (já estudou hoje), não altera a ofensiva_atual
    }

    usuario.ultima_atividade = hoje;
    return await this.usuarioRepository.save(usuario);
  }

  /**
   * Salva o Token de Notificação Push do Expo.
   */
  async salvarPushToken(id: number, token: string): Promise<Usuario> {
    const usuario = await this.findOne(id);
    usuario.push_token = token;
    return await this.usuarioRepository.save(usuario);
  }

  /**
   * Procura um utilizador específico pelo ID.
   */
  async findOne(id: number): Promise<Usuario> {
    const usuario = await this.usuarioRepository.findOneBy({ id_usuario: id });
    
    if (!usuario) {
      throw new NotFoundException(`Usuário ${id} não encontrado no Minerva.`);
    }
    return usuario;
  }

  /**
   * Procura um utilizador pelo E-mail.
   */
  async findByEmail(email: string): Promise<Usuario | null> {
    return await this.usuarioRepository.findOneBy({ email });
  }

  /**
   * Validação de credenciais de login com hash bcrypt.
   */
  async validateUser(email: string, senha: string): Promise<Usuario> {
    const usuario = await this.findByEmail(email);

    if (!usuario) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }

    return usuario;
  }
}