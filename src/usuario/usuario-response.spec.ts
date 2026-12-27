import { UsuarioService } from './usuario.service';

describe('Public ranking projection', () => {
  it('selects and returns only public fields even if repository returns additional data', async () => {
    const repo = {
      find: jest
        .fn()
        .mockResolvedValue([
          {
            id_usuario: 1,
            nome: 'Student',
            xp_total: 10,
            email: 'private@example.test',
            senha: 'private',
            push_token: 'private',
          },
        ]),
    };
    const service = new UsuarioService(repo as any);
    expect(await service.getRanking()).toEqual([
      { id_usuario: 1, nome: 'Student', xp_total: 10 },
    ]);
    expect(repo.find).toHaveBeenCalledWith({
      select: { id_usuario: true, nome: true, xp_total: true },
      order: { xp_total: 'DESC', id_usuario: 'ASC' },
      take: 10,
    });
  });
});
