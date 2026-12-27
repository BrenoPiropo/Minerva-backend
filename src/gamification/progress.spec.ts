import { DataSource } from 'typeorm';
import { historyPage, ProgressController, ProgressService } from './progress';
import { Usuario } from '../entities/usuario.entity';
test('overview uses only the account and converts MySQL aggregate strings',async()=>{
 const query=jest.fn().mockResolvedValueOnce([{activity:'lesson',attempts:'4',correct:'3',sessions:'2'}]).mockResolvedValueOnce([{category:'Food',total:'10',seen:'2',attempts:'5',correct:'3'}]);
 const service=new ProgressService({query} as unknown as DataSource);
 expect(await service.overview(42)).toEqual({sessions:2,attempts:4,correct:3,activities:[{activity:'lesson',attempts:4,correct:3,sessions:2}],vocabulary:[{category:'Food',total:10,seen:2,attempts:5,correct:3}]});
 expect(query.mock.calls[0][0]).toContain('id_usuario=?');
 expect(query.mock.calls[1][0]).toContain('s.fk_usuario=?');
 expect(query.mock.calls.map(c=>c[1])).toEqual([[42],[42]]);
});
test('history has stable order, excludes rewards, bounds pagination, and uses authenticated account',async()=>{
 const query=jest.fn().mockResolvedValue(Array.from({length:21},(_,i)=>({activity:'lesson',sourceId:String(i),day:'2026-12-27',attempts:'2',correct:'1',xp:'10'})));
 const controller=new ProgressController(new ProgressService({query} as unknown as DataSource));
 const result=await controller.history({id_usuario:7} as Usuario,'2');
 expect(result.items).toHaveLength(20);expect(result.hasMore).toBe(true);expect(result.page).toBe(2);
 expect(query.mock.calls[0][0]).toContain("kind IN ('answer','completion')");
 expect(query.mock.calls[0][1]).toEqual([7,21,20]);
});
test('page rejects injection and invalid indices',()=>{
 expect(historyPage(undefined)).toBe(1);
 for(const page of ['0','-1','1 OR 1=1','1.5','100000', ['1']])expect(()=>historyPage(page)).toThrow();
});
