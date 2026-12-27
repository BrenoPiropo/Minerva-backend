import { effectiveStreak,levelFor } from '../gamification/rules';
import { Usuario } from '../entities/usuario.entity';

export function publicRankingEntry(user: Usuario) {
  return {
    id_usuario: user.id_usuario,
    nome: user.nome,
    xp_total: user.xp_total,
  };
}

export function privateProfile(user: Usuario) {
  return {
    id_usuario: user.id_usuario,
    nome: user.nome,
    email: user.email,
    nivel: String(levelFor(user.xp_total)),
    data_criacao: user.data_criacao,
    xp_total: user.xp_total,
    ofensiva_atual: effectiveStreak(user),
    maior_ofensiva: user.maior_ofensiva,
    ultima_atividade: user.ultima_atividade,
  };
}
