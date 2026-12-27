import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import * as request from 'supertest';
import { WordController } from './word.controller';
import { WordService } from './word.service';

describe('WordController — Minerva 1.0', () => {
  let app: INestApplication;
  const words = [{ idWord: 1, nome: 'Hello' }];
  const wordService = { findWords: jest.fn().mockResolvedValue(words) };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [WordController],
      providers: [{ provide: WordService, useValue: wordService }, ConfigService],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('does not expose the former tutor POST route', async () => {
    await request(app.getHttpServer())
      .post('/words/ai-tutor')
      .send({ message: 'Hello', history: [] })
      .expect(404);
  });

  it('keeps the vocabulary endpoint available', async () => {
    await request(app.getHttpServer())
      .get('/words?difficulty=Beginner&limit=10')
      .expect(200, words);
    expect(wordService.findWords).toHaveBeenCalledWith(
      'Beginner',
      undefined,
      10,
    );
  });

  it.each(['0','-1','101','NaN','2.5','999999','1&limit=2'])('rejects unsafe limit %s',async(limit)=>{
    await request(app.getHttpServer()).get('/words?limit='+limit).expect(400);
  });});
