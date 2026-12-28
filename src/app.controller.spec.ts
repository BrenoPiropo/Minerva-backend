import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;
  const db = {isInitialized:true,migrations:[{name:"FixtureMigration"}],query:jest.fn()};

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService,{provide:DataSource,useValue:db}],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });
  it('returns a minimal health response', () => {
    expect(appController.health()).toEqual({ status: 'ok' });
  });
  it('checks applied migrations and returns no internal information', async()=>{
    db.query.mockResolvedValueOnce([{name:'FixtureMigration'}]);
    await expect(appController.ready()).resolves.toEqual({status:'ready'});
    db.query.mockResolvedValueOnce([]);
    await expect(appController.ready()).rejects.toMatchObject({status:503,message:'Service not ready'});
    db.query.mockRejectedValueOnce(new Error('Private database details'));
    await expect(appController.ready()).rejects.toMatchObject({status:503,message:'Service not ready'});
  });
});
