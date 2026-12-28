import { ProgressController, ProgressService } from '../gamification/progress';
import { GamificationController,GamificationService } from '../gamification/gamification.module';
import { DesafioController } from '../desafio/desafio.controller';
import { DesafioService } from '../desafio/desafio.service';
import { PracticeController } from '../practice/practice.module';
import { PracticeService } from '../practice/practice.service';
import { LearningController } from '../learning/learning.controller';
import { LearningService } from '../learning/learning.service';
import { LESSONS } from '../learning/catalog';
import {
  answerLesson,
  catalogState,
  emptyLearning,
  lessonDetail,
  LearningState,
} from '../learning/learning.model';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OnboardingController } from '../onboarding/onboarding.controller';
import { OnboardingService } from '../onboarding/onboarding.service';
import { UsuarioOnboarding } from '../entities/usuario-onboarding.entity';
import {
  OnboardingState,
  POLICY_VERSION,
} from '../onboarding/onboarding.model';
import {
  INestApplication,
  ValidationPipe,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { randomBytes } from 'crypto';
import * as request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { JwtStrategy } from './strategies/jwt.strategy';
import { StatusController } from '../status/status.controller';
import { StatusService } from '../status/status.service';
import { UsuarioController } from '../usuario/usuario.controller';
import { UsuarioService } from '../usuario/usuario.service';
import { WordController } from '../word/word.controller';
import { WordService } from '../word/word.service';
import { NotificationController } from '../notification/notification.controller';
import { NotificationService } from '../notification/notification.service';

describe('MN10-004 JWT authorization', () => {
  let app: INestApplication;
  const secret = randomBytes(32).toString('hex');
  const jwt = new JwtService({ secret, signOptions: { expiresIn: '1h' } });
  const bearer = (id: number) => `Bearer ${jwt.sign({ sub: id })}`;
  const user = {
    id_usuario: 1,
    nome: 'Student',
    email: 'student@example.test',
    xp_total: 10,
    senha: 'not-for-output',
    push_token: 'private-device-token',
  };
  const admin = { ...user, id_usuario: 2 };
  const users = {
    findOne: jest.fn(async (id: number) => {
      if (id === 1) return user;
      if (id === 2) return admin;
      throw new NotFoundException();
    }),
    revokeSessions:jest.fn(async()=>{}),
    issuePasswordReset:jest.fn().mockResolvedValue({code:"synthetic"}),
    resetPassword:jest.fn().mockResolvedValue({reset:true}),
    exportAccount:jest.fn(async id=>({profile:{id_usuario:id}})),
    deleteAccount:jest.fn(async()=>({deleted:true})),
    updateName: jest.fn(async (id,nome)=>({...user,id_usuario:id,nome})),
    validateUser: jest.fn().mockResolvedValue(user),
    create: jest.fn().mockResolvedValue(user),
    getRanking: jest
      .fn()
      .mockResolvedValue([{ id_usuario: 1, nome: 'Student', xp_total: 10 }]),
  };
  const status = {
    atualizarProgresso: jest.fn().mockResolvedValue({ acertos: 1 }),
    getPalavrasParaRevisao: jest.fn().mockResolvedValue([]),
  };
  const progress={overview:jest.fn().mockResolvedValue({sessions:0}),history:jest.fn().mockResolvedValue({page:1,items:[],hasMore:false})};
  const gamification={summary:jest.fn().mockResolvedValue({goalXp:50})};
  const challenges={getDesafiosDoDia:jest.fn().mockResolvedValue([]),resgatarRecompensa:jest.fn().mockResolvedValue({alreadyClaimed:false})};
  const practice = { start: jest.fn().mockResolvedValue({round:null}), action: jest.fn().mockResolvedValue({status:'won'}) };
  const words = { seedWords: jest.fn().mockResolvedValue({ count: 0 }) };
  const notifications = {
    notificarOfensivasEmRisco: jest
      .fn()
      .mockResolvedValue({ usuariosNotificados: 0 }),
  };
  const learningRows = new Map<number, LearningState>();
  const stateFor = (id: number) => {
    if (!learningRows.has(id)) learningRows.set(id, emptyLearning());
    return learningRows.get(id);
  };
  const learning = {
    catalog: jest.fn(async (id) => catalogState(stateFor(id))),
    detail: jest.fn(async (id, lesson) => lessonDetail(stateFor(id), lesson)),
    answer: jest.fn(async (id, lesson, dto) =>
      answerLesson(stateFor(id), lesson, dto.questionId, dto.option),
    ),
  };
  let adminIds = '2';
  const onboardingRows = new Map<number, OnboardingState>();
  const onboardingRepo = {
    findOneBy: jest.fn(async ({ id_usuario }: { id_usuario: number }) =>
      onboardingRows.has(id_usuario)
        ? { id_usuario, state: onboardingRows.get(id_usuario) }
        : null,
    ),
    upsert: jest.fn(
      async ({
        id_usuario,
        state,
      }: {
        id_usuario: number;
        state: OnboardingState;
      }) => {
        onboardingRows.set(id_usuario, structuredClone(state));
      },
    ),
  };
  const draft = {
    step: 0,
    answers: [-1, -1, -1, -1, -1, -1],
    skipPlacement: false,
    level: null,
    goal: null,
    minutes: null,
    days: null,
    policyVersion: POLICY_VERSION,
    termsAccepted: false,
    metricsOptIn: false,
    complete: false,
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [PassportModule],
      controllers: [
        AuthController,
        UsuarioController,
        StatusController,
        WordController,
        NotificationController,
        OnboardingController,
        LearningController,
        PracticeController,
        GamificationController,
        ProgressController,
        DesafioController,
      ],
      providers: [
        AuthService,
        OnboardingService,
        { provide: LearningService, useValue: learning },
        { provide: PracticeService, useValue: practice },
        { provide: GamificationService,useValue:gamification },
        { provide: ProgressService,useValue:progress },
        { provide: DesafioService,useValue:challenges },
        {
          provide: getRepositoryToken(UsuarioOnboarding),
          useValue: onboardingRepo,
        },
        JwtStrategy,
        AdminGuard,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: JwtService, useValue: jwt },
        {
          provide: ConfigService,
          useValue: {
            get: (name: string) => (name === 'JWT_SECRET' ? secret : adminIds),
          },
        },
        { provide: UsuarioService, useValue: users },
        { provide: StatusService, useValue: status },
        { provide: WordService, useValue: words },
        { provide: NotificationService, useValue: notifications },
      ],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    adminIds = '2';
    onboardingRows.clear();
    learningRows.clear();
  });
  afterAll(async () => {
    await app?.close();
  });

  it('isolates profile and progress using the JWT subject',async()=>{
    await request(app.getHttpServer()).get('/progress/me').expect(401);
    await request(app.getHttpServer()).get('/progress/history').expect(401);
    await request(app.getHttpServer()).patch('/usuarios/me').send({nome:'Ana'}).expect(401);
    await request(app.getHttpServer()).get('/progress/me?id_usuario=2').set('Authorization',bearer(1)).expect(200);
    expect(progress.overview).toHaveBeenCalledWith(1);
    await request(app.getHttpServer()).get('/progress/history?page=2&id_usuario=1').set('Authorization',bearer(2)).expect(200);
    expect(progress.history).toHaveBeenCalledWith(2,2);
    await request(app.getHttpServer()).get('/progress/history?page=0').set('Authorization',bearer(1)).expect(400);
    await request(app.getHttpServer()).patch('/usuarios/me').set('Authorization',bearer(1)).send({nome:'Ana',id_usuario:2}).expect(400);
    await request(app.getHttpServer()).patch('/usuarios/me').set('Authorization',bearer(1)).send({nome:' Ana '}).expect(200);
    expect(users.updateName).toHaveBeenCalledWith(1,'Ana');
  });

  it.each(['/status/revisao', '/usuarios/1', '/auth/me', '/onboarding'])(
    'rejects unauthenticated access to %s',
    async (path) => {
      await request(app.getHttpServer()).get(path).expect(401);
    },
  );

  it('starts empty and never exposes the placement answer key', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/onboarding')
      .set('Authorization', bearer(1))
      .expect(200);
    expect(body.state.completed).toBe(false);
    expect(body.state.metricsOptIn).toBe(false);
    expect(body.questions).toHaveLength(6);
    body.questions.forEach((question) =>
      expect(question).not.toHaveProperty('correct'),
    );
  });

  it('rejects unauthorized, extra account IDs and invalid consent values before persisting', async () => {
    await request(app.getHttpServer())
      .put('/onboarding')
      .send(draft)
      .expect(401);
    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', bearer(1))
      .send({ ...draft, id_usuario: 2 })
      .expect(400);
    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', bearer(1))
      .send({ ...draft, termsAccepted: 'false' })
      .expect(400);
    expect(onboardingRepo.upsert).not.toHaveBeenCalled();
  });

  it('persists resume position and partial placement separately for each account', async () => {
    const partial = {
      ...draft,
      step: 1,
      termsAccepted: true,
      answers: [0, -1, -1, -1, -1, -1],
    };
    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', bearer(1))
      .send(partial)
      .expect(200);
    const resumed = await request(app.getHttpServer())
      .get('/onboarding')
      .set('Authorization', bearer(1))
      .expect(200);
    expect(resumed.body.state).toMatchObject({
      step: 1,
      answers: partial.answers,
      completed: false,
    });
    const other = await request(app.getHttpServer())
      .get('/onboarding')
      .set('Authorization', bearer(2))
      .expect(200);
    expect(other.body.state).toMatchObject({
      step: 0,
      answers: draft.answers,
      completed: false,
      termsAccepted: false,
    });
  });

  it('rejects incomplete placement or missing preferences when completing', async () => {
    const auth = bearer(1);
    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', auth)
      .send({ ...draft, step: 2, termsAccepted: true })
      .expect(400);
    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', auth)
      .send({
        ...draft,
        step: 2,
        termsAccepted: true,
        skipPlacement: true,
        complete: true,
      })
      .expect(400);
    expect(onboardingRepo.upsert).not.toHaveBeenCalled();
  });

  it('calculates placement on the server, accepts user level choice and allows independent metrics revocation', async () => {
    const input = {
      ...draft,
      step: 2,
      termsAccepted: true,
      answers: [0, 1, 2, 0, 1, 2],
      level: 'A1_INICIO',
      goal: 'viagem',
      minutes: 10,
      days: 5,
      metricsOptIn: true,
      complete: true,
    };
    const { body } = await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', bearer(1))
      .send(input)
      .expect(200);
    expect(body.placement).toEqual({
      score: 6,
      total: 6,
      suggestedLevel: 'A1_REVISAO',
    });
    expect(body.state).toMatchObject({
      level: 'A1_INICIO',
      completed: true,
      metricsOptIn: true,
      termsAccepted: true,
    });
    expect(body.state.acceptedAt).toBeTruthy();
    const edit = await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', bearer(1))
      .send({
        ...input,
        metricsOptIn: false,
        complete: false,
        goal: 'carreira',
      })
      .expect(200);
    expect(edit.body.state).toMatchObject({
      completed: true,
      metricsOptIn: false,
      goal: 'carreira',
      acceptedAt: body.state.acceptedAt,
    });
  });

  it('supports skipping without fake placement and rejects stale privacy version', async () => {
    const input = {
      ...draft,
      step: 2,
      termsAccepted: true,
      skipPlacement: true,
      level: 'A1_REVISAO',
      goal: 'estudos',
      minutes: 5,
      days: 3,
      complete: true,
    };
    const { body } = await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', bearer(1))
      .send(input)
      .expect(200);
    expect(body.placement).toBeNull();
    expect(body.state.completed).toBe(true);
    await request(app.getHttpServer())
      .put('/onboarding')
      .set('Authorization', bearer(1))
      .send({ ...input, policyVersion: 'old' })
      .expect(409);
  });

  it('requires JWT for the curriculum and binds answers to the authenticated account', async () => {
    const lesson = LESSONS[0],
      question = lesson.questions[0];
    await request(app.getHttpServer()).get('/learning/catalog').expect(401);
    await request(app.getHttpServer())
      .post('/learning/lessons/' + lesson.id + '/answer')
      .send({ questionId: question.id, option: 0 })
      .expect(401);
    await request(app.getHttpServer())
      .post('/learning/lessons/' + lesson.id + '/answer')
      .set('Authorization', bearer(1))
      .send({ questionId: question.id, option: 0, id_usuario: 2 })
      .expect(400);
    expect(learning.answer).not.toHaveBeenCalled();
    const { body } = await request(app.getHttpServer())
      .post('/learning/lessons/' + lesson.id + '/answer')
      .set('Authorization', bearer(1))
      .send({ questionId: question.id, option: question.correct })
      .expect(201);
    expect(body.lesson.answered).toBe(1);
    expect(learning.answer).toHaveBeenCalledWith(
      1,
      lesson.id,
      expect.objectContaining({
        questionId: question.id,
        option: question.correct,
      }),
    );
    const other = await request(app.getHttpServer())
      .get('/learning/lessons/' + lesson.id)
      .set('Authorization', bearer(2))
      .expect(200);
    expect(other.body.lesson.answered).toBe(0);
    await request(app.getHttpServer())
      .get('/learning/lessons/' + LESSONS[1].id)
      .set('Authorization', bearer(1))
      .expect(403);
  });

  it('blocks progress for another account before writing', async () => {
    await request(app.getHttpServer())
      .post('/status/registrar')
      .set('Authorization', bearer(1))
      .send({ id_usuario: 2, id_word: 1, tipo: 'acerto' })
      .expect(403);
    expect(status.atualizarProgresso).not.toHaveBeenCalled();
  });

  it.each([{}, { id_usuario: 1 }])(
    'blocks legacy unverified progress (%j)',
    async (legacy) => {
      await request(app.getHttpServer())
        .post('/status/registrar')
        .set('Authorization', bearer(1))
        .send({ ...legacy, id_word: 1, tipo: 'acerto' })
        .expect(410);
      expect(status.atualizarProgresso).not.toHaveBeenCalled();
    },
  );

  it('rejects invalid word IDs', async () => {
    await request(app.getHttpServer())
      .post('/status/registrar')
      .set('Authorization', bearer(1))
      .send({ id_word: 0, tipo: 'acerto' })
      .expect(400);
    expect(status.atualizarProgresso).not.toHaveBeenCalled();
  });

  it('validates personal goal and reward claims against authenticated account',async()=>{
    await request(app.getHttpServer()).get('/gamification/me').expect(401);
    await request(app.getHttpServer()).patch('/gamification/goal').set('Authorization',bearer(1)).send({goalXp:500}).expect(400);
    await request(app.getHttpServer()).patch('/gamification/goal').set('Authorization',bearer(1)).send({goalXp:50,id_usuario:2}).expect(400);
    await request(app.getHttpServer()).patch('/gamification/goal').set('Authorization',bearer(1)).send({goalXp:100}).expect(200);
    expect(gamification.summary).toHaveBeenCalledWith(1,100);
    await request(app.getHttpServer()).post('/usuarios/ofensiva').set('Authorization',bearer(1)).expect(410);
    await request(app.getHttpServer()).post('/desafios/resgatar/invalid').set('Authorization',bearer(1)).expect(400);
    await request(app.getHttpServer()).post('/desafios/resgatar/3').set('Authorization',bearer(1)).expect(201);
    expect(challenges.resgatarRecompensa).toHaveBeenCalledWith(1,3);
  });

  it('requires JWT for practice and rejects injected account or score', async () => {
    await request(app.getHttpServer()).post('/practice/rounds').send({ activity:'review' }).expect(401);
    await request(app.getHttpServer()).post('/practice/rounds').set('Authorization', bearer(1)).send({ activity:'review',id_usuario:2 }).expect(400);
    await request(app.getHttpServer()).post('/practice/rounds').set('Authorization', bearer(1)).send({ activity:'review' }).expect(201);
    expect(practice.start).toHaveBeenCalledWith(1,'review',undefined,undefined);
    const id = '1f754e1c-e636-49f0-86cf-79b270afbfe1';
    await request(app.getHttpServer()).post('/practice/rounds/'+id+'/actions').set('Authorization', bearer(1)).send({ seq:0,action:'answer',value:'book',xp:1000 }).expect(400);
    await request(app.getHttpServer()).post('/practice/rounds/'+id+'/actions').set('Authorization', bearer(1)).send({ seq:0,action:'answer',value:'book' }).expect(201);
    expect(practice.action).toHaveBeenCalledWith(1,id,0,'answer','book');
  });
  it('blocks reading another account review', async () => {
    await request(app.getHttpServer())
      .get('/status/revisao/2')
      .set('Authorization', bearer(1))
      .expect(403);
    expect(status.getPalavrasParaRevisao).not.toHaveBeenCalled();
  });

  it.each(['/status/revisao', '/status/revisao/1'])(
    'reads own review via %s',
    async (path) => {
      await request(app.getHttpServer())
        .get(path)
        .set('Authorization', bearer(1))
        .expect(200);
      expect(status.getPalavrasParaRevisao).toHaveBeenCalledWith(1);
    },
  );

  it('blocks reading another account profile', async () => {
    await request(app.getHttpServer())
      .get('/usuarios/2')
      .set('Authorization', bearer(1))
      .expect(403);
    expect(users.findOne).not.toHaveBeenCalledWith(2);
  });

  it.each(['/auth/me', '/usuarios/me', '/usuarios/1'])(
    'does not expose secrets in own profile via %s',
    async (path) => {
      const { body } = await request(app.getHttpServer())
        .get(path)
        .set('Authorization', bearer(1))
        .expect(200);
      expect(body).toMatchObject({ id_usuario: 1, email: user.email });
      expect(body).not.toHaveProperty('senha');
      expect(body).not.toHaveProperty('push_token');
    },
  );

  it('rejects invalid login fields before calling the authentication service', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'invalid', senha: ' ' })
      .expect(400);
    expect(users.validateUser).not.toHaveBeenCalled();
  });

  it.each(['12345', ' '.repeat(6), '😀'.repeat(19)])(
    'rejects invalid registration password',
    async (senha) => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ nome: 'Student', email: user.email, senha })
        .expect(400);
      expect(users.create).not.toHaveBeenCalled();
    },
  );

  it('registers a valid account and returns a JWT bound to the private profile', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        nome: ' Student ',
        email: ' ' + user.email + ' ',
        senha: 'secret123',
      })
      .expect(201);
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: 'Student',
        email: user.email,
        senha: 'secret123',
      }),
    );
    expect(jwt.verify(body.access_token).sub).toBe(user.id_usuario);
    expect(body.usuario.id_usuario).toBe(user.id_usuario);
    expect(body.usuario).not.toHaveProperty('senha');
    expect(body.usuario).not.toHaveProperty('push_token');
  });

  it('does not expose secrets after login', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: user.email, senha: 'test-password' })
      .expect(201);
    expect(body.usuario).not.toHaveProperty('senha');
    expect(body.usuario).not.toHaveProperty('push_token');
    expect(jwt.verify(body.access_token).sub).toBe(1);
  });

  it('requires an admin for issuing password recovery and validates reset payload',async()=>{
    const http=()=>request(app.getHttpServer());
    const issue='/auth/admin/password-reset';
    await http().post(issue).send({email:'student@example.test'}).expect(401);
    await http().post(issue).set('Authorization',bearer(1)).send({email:'student@example.test'}).expect(403);
    await http().post(issue).set('Authorization',bearer(2)).send({email:'student@example.test'}).expect(201);
    expect(users.issuePasswordReset).toHaveBeenCalledWith('student@example.test');
    await http().post('/auth/password-reset').send({code:'bad',senha:'valid-password'}).expect(400);
    await http().post('/auth/password-reset').send({code:'a'.repeat(64),senha:'valid-password'}).expect(201,{reset:true});
  });
  it('only exports and deletes data in the authenticated account',async()=>{
    const http=()=>request(app.getHttpServer());
    await http().get('/usuarios/me/export').expect(401);
    await http().delete('/usuarios/me').send({senha:'test-password'}).expect(401);
    await http().get('/usuarios/me/export').set('Authorization',bearer(1)).expect(200,{profile:{id_usuario:1}});
    await http().delete('/usuarios/me').set('Authorization',bearer(1)).send({senha:'test-password',id_usuario:2}).expect(400);
    await http().delete('/usuarios/me').set('Authorization',bearer(1)).send({senha:'test-password'}).expect(200);
    expect(users.exportAccount).toHaveBeenCalledWith(1);
    expect(users.deleteAccount).toHaveBeenCalledWith(1,'test-password');
  });
  it('rejects old session versions and revokes only the authenticated account',async()=>{
    const http=()=>request(app.getHttpServer());
    await http().post('/auth/logout').expect(401);
    await http().post('/auth/logout').set('Authorization',bearer(1)).expect(201,{revoked:true});
    expect(users.revokeSessions).toHaveBeenCalledWith(1);
    Object.assign(user,{session_version:1});
    try{
      await http().get('/auth/me').set('Authorization',bearer(1)).expect(401);
      await http().get('/auth/me').set('Authorization','Bearer '+jwt.sign({sub:1,ver:1})).expect(200);
    }finally{Object.assign(user,{session_version:0});}
  });
  it('rejects a token for a deleted account', async () => {
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', bearer(999))
      .expect(401);
  });

  it('rejects expired and non-expiring tokens', async () => {
    const expired = jwt.sign({ sub: 1 }, { expiresIn: -1 });
    const noExpiry = new JwtService({ secret }).sign({ sub: 1 });
    for (const token of [expired, noExpiry]) {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
    }
  });

  it('requires authentication and returns only ranking fields', async () => {
    await request(app.getHttpServer()).get('/usuarios/ranking').expect(401);
    await request(app.getHttpServer())
      .get('/usuarios/ranking')
      .set('Authorization',bearer(1))
      .expect(200, [{ id_usuario: 1, nome: 'Student', xp_total: 10 }]);
  });

  it.each(['/words/seed', '/notifications/lembrete-ofensiva'])(
    'requires admin JWT for %s',
    async (path) => {
      await request(app.getHttpServer()).post(path).expect(401);
      await request(app.getHttpServer())
        .post(path)
        .set('Authorization', bearer(1))
        .expect(403);
      expect(words.seedWords).not.toHaveBeenCalled();
      expect(notifications.notificarOfensivasEmRisco).not.toHaveBeenCalled();
      await request(app.getHttpServer())
        .post(path)
        .set('Authorization', bearer(2))
        .expect(path==='/words/seed'?201:410);
    },
  );

  it.each(['', '2,invalid'])(
    'fails closed with absent or malformed admin config (%j)',
    async (value) => {
      adminIds = value;
      await request(app.getHttpServer())
        .post('/words/seed')
        .set('Authorization', bearer(2))
        .expect(403);
      expect(words.seedWords).not.toHaveBeenCalled();
    },
  );

  it('rejects malformed practice actions and disables legacy push token upload',async()=>{
    const path='/practice/rounds/550e8400-e29b-41d4-a716-446655440000/actions';
    for(const body of [{seq:0,action:'answer',value:null},{seq:0,action:'answer',value:1},{seq:true,action:'cancel'}])
      await request(app.getHttpServer()).post(path).set('Authorization',bearer(1)).send(body).expect(400);
    expect(practice.action).not.toHaveBeenCalled();
    await request(app.getHttpServer()).post('/practice/rounds').set('Authorization',bearer(1)).send({activity:'rush',untimed:'false'}).expect(400);
    await request(app.getHttpServer()).post('/usuarios/push-token').set('Authorization',bearer(1)).send({token:'synthetic'}).expect(410);
  });});
