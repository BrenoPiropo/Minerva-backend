import {ConfigModule} from '@nestjs/config';
import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import * as request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
describe('HTTP auth throttling',()=>{
 let app:INestApplication;
 const service={login:jest.fn().mockResolvedValue({})};
 beforeAll(async()=>{
  const module=await Test.createTestingModule({imports:[ConfigModule,ThrottlerModule.forRoot([{ttl:60000,limit:100}])],controllers:[AuthController],providers:[{provide:AuthService,useValue:service},{provide:APP_GUARD,useClass:ThrottlerGuard}]}).compile();
  app=module.createNestApplication();await app.init();
 });
 afterAll(async()=>{await app?.close();});
 it('blocks the eleventh request to login in one minute before invoking auth',async()=>{
  for(let i=0;i<10;i++)await request(app.getHttpServer()).post('/auth/login').send({email:'synthetic@example.test',senha:'not-real'}).expect(201);
  await request(app.getHttpServer()).post('/auth/login').send({email:'synthetic@example.test',senha:'not-real'}).expect(429);
  expect(service.login).toHaveBeenCalledTimes(10);
 });
});
