import { BadRequestException, Controller, Get, Injectable, Query } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';

const PAGE_SIZE = 20;
const number = (value: unknown) => Number(value);
type ActivityRow = { activity: string; attempts: string; correct: string; sessions: string };
type HistoryRow = { activity: string; sourceId: string; day: string; attempts: string; correct: string; xp: string };
type CategoryRow = { category: string; total: string; seen: string; attempts: string; correct: string };
export function historyPage(raw: unknown): number {
  if (raw === undefined) return 1;
  if (typeof raw !== 'string' || !/^[1-9]\d{0,4}$/.test(raw)) throw new BadRequestException('Pagina invalida.');
  return Number(raw);
}
@Injectable()
export class ProgressService {
  constructor(private readonly db: DataSource) {}
  async overview(id: number) {
    const activities: ActivityRow[] = await this.db.query(
      "SELECT activity, SUM(attempts) attempts, SUM(correct) correct, COUNT(DISTINCT source_id) sessions FROM learning_event WHERE id_usuario=? AND kind='answer' AND attempts>0 GROUP BY activity ORDER BY activity", [id]);
    const categories: CategoryRow[] = await this.db.query(
      'SELECT w.categoria category, COUNT(*) total, SUM(CASE WHEN COALESCE(s.acertos,0)+COALESCE(s.erros,0)>0 THEN 1 ELSE 0 END) seen, SUM(COALESCE(s.acertos,0)+COALESCE(s.erros,0)) attempts, SUM(COALESCE(s.acertos,0)) correct FROM word w LEFT JOIN usuario_word_status s ON s.fk_word=w.idWord AND s.fk_usuario=? GROUP BY w.categoria ORDER BY w.categoria', [id]);
    const modes = activities.map(a => ({activity:a.activity, attempts:number(a.attempts), correct:number(a.correct), sessions:number(a.sessions)}));
    return {sessions:modes.reduce((n,a)=>n+a.sessions,0), attempts:modes.reduce((n,a)=>n+a.attempts,0), correct:modes.reduce((n,a)=>n+a.correct,0), activities:modes,
      vocabulary:categories.map(c=>({category:c.category,total:number(c.total),seen:number(c.seen),attempts:number(c.attempts),correct:number(c.correct)}))};
  }
  async history(id: number, page: number) {
    const rows: HistoryRow[] = await this.db.query(
      "SELECT activity, source_id sourceId, DATE_FORMAT(MAX(day),'%Y-%m-%d') day, SUM(attempts) attempts, SUM(correct) correct, SUM(xp) xp FROM learning_event WHERE id_usuario=? AND kind IN ('answer','completion') GROUP BY activity, source_id HAVING SUM(attempts)>0 ORDER BY MAX(created_at) DESC, activity ASC, source_id ASC LIMIT ? OFFSET ?", [id,PAGE_SIZE+1,(page-1)*PAGE_SIZE]);
    return {page,hasMore:rows.length>PAGE_SIZE,items:rows.slice(0,PAGE_SIZE).map(r=>({activity:r.activity,sourceId:r.sourceId,day:r.day,attempts:number(r.attempts),correct:number(r.correct),xp:number(r.xp)}))};
  }
}
@Controller('progress')
export class ProgressController {
  constructor(private readonly service: ProgressService) {}
  @Get('me') overview(@CurrentUser() user: Usuario) {return this.service.overview(user.id_usuario);}
  @Get('history') history(@CurrentUser() user: Usuario,@Query('page') page?:string) {return this.service.history(user.id_usuario,historyPage(page));}
}
