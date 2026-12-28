import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, ClassSerializerInterceptor } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import {journalFromEnvironment} from './backup/journal';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  if(configService.get('NODE_ENV')==='production')journalFromEnvironment(true);

  // Security Headers
  app.use(helmet());

  // CORS Configuration
  const production=configService.get('NODE_ENV')==='production';
  const corsOrigin = configService.get<string>('CORS_ORIGIN', production?'':'*');
  if(production&&corsOrigin==='*')throw new Error('Wildcard CORS forbidden in production');
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map(origin=>origin.trim()).filter(Boolean),
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: false,
  });

  // Global Input Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global Class Serializer (oculta a senha de qualquer resposta JSON automaticamente)
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port, configService.get<string>('BIND_HOST','0.0.0.0'));
  console.log(`🚀 Aplicação Minerva Backend rodando com segurança na porta: ${port}`);
}
bootstrap();
