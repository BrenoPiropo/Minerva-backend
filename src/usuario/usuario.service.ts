import { privateProfile } from './usuario-response';
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Usuario } from '../entities/usuario.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { publicRankingEntry } from './usuario-response';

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

    try {
      return await this.usuarioRepository.save(novoUsuario);
    } catch (error) {
      if (
        error?.code === 'ER_DUP_ENTRY' ||
        error?.driverError?.code === 'ER_DUP_ENTRY'
      ) {
        throw new BadRequestException('Este e-mail já está em uso no Minerva.');
      }
      throw error;
    }
  }

  /**
   * Procura o ranking dos 10 melhores utilizadores por XP.
   */
  async getRanking() {
    const users = await this.usuarioRepository.find({
      select: { id_usuario: true, nome: true, xp_total: true },
      order: { xp_total: 'DESC', id_usuario: 'ASC' },
      take: 10,
    });
    return users.map(publicRankingEntry);
  }

  /**
   * Adiciona XP e calcula o Nível.
   */
  async exportAccount(id:number){
    return this.usuarioRepository.manager.transaction(async manager=>{
      const user=await manager.getRepository(Usuario).findOneBy({id_usuario:id});
      if(!user)throw new NotFoundException();
      const query=(sql:string)=>manager.query(sql,[id]);
      const [onboarding,learning,words,events,challenges,rounds]=await Promise.all([
        query('SELECT state,updated_at FROM usuario_onboarding WHERE id_usuario=?'),
        query('SELECT state,updated_at FROM usuario_learning WHERE id_usuario=?'),
        query('SELECT s.id_status,s.acertos,s.erros,s.status_revisao,s.next_review_at,s.review_stage,w.nome,w.traducao FROM usuario_word_status s JOIN word w ON w.idWord=s.fk_word WHERE s.fk_usuario=?'),
        query('SELECT event_key,activity,kind,source_id,attempts,correct,xp,day,created_at FROM learning_event WHERE id_usuario=?'),
        query('SELECT ud.id_usuario_desafio,ud.progresso_atual,ud.concluido,ud.resgatado,ud.data_desafio,d.titulo,d.tipo FROM usuario_desafio ud JOIN desafio_diario d ON d.id_desafio=ud.id_desafio WHERE ud.id_usuario=?'),
        query('SELECT id,state,updated_at FROM practice_round WHERE id_usuario=?'),
      ]);
      return {format:'minerva-data-v1',exportedAt:new Date().toISOString(),profile:{...privateProfile(user),dailyGoalXp:user.daily_goal_xp},onboarding,learning,words,events,challenges,rounds:rounds.map(r=>{
        const state=typeof r.state==='string'?JSON.parse(r.state):r.state;
        return {id:r.id,activity:state.activity,status:state.status,attempts:state.attempts,correct:state.correct,xp:state.xp,updatedAt:r.updated_at};
      })};
    });
  }

  async deleteAccount(id:number,senha:unknown){
    if(typeof senha!=='string'||!senha.trim()||Buffer.byteLength(senha)>72)throw new BadRequestException('Confirme sua senha.');
    return this.usuarioRepository.manager.transaction(async manager=>{
      const repo=manager.getRepository(Usuario);
      const user=await repo.findOne({where:{id_usuario:id},lock:{mode:'pessimistic_write'}});
      if(!user)throw new NotFoundException();
      if(!await bcrypt.compare(senha,user.senha))throw new BadRequestException('Senha incorreta.');
      // The legacy status FK does not cascade; other account FKs do.
      await manager.query('DELETE FROM usuario_word_status WHERE fk_usuario=?',[id]);
      await repo.delete({id_usuario:id});
      return {deleted:true};
    });
  }

  async revokeSessions(id:number){await this.usuarioRepository.increment({id_usuario:id},"session_version",1);}
  async updateName(id: number, nome: unknown): Promise<Usuario> {
    if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 255) throw new BadRequestException('Nome invalido.');
    await this.usuarioRepository.update(id, { nome: nome.trim() });
    return this.findOne(id);
  }

  async salvarPushToken(id: number, token: string): Promise<Usuario> {
    await this.usuarioRepository.update(id,{push_token:token}); return this.findOne(id);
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
