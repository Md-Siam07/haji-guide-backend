import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { resolve } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.enableCors({ origin: config.get<string>('CORS_ORIGIN')?.split(',') ?? false });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useStaticAssets(resolve(config.get<string>('UPLOAD_DIR', './uploads')), { prefix: '/files' });

  const doc = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Hajj Platform API').setVersion('0.1').addBearerAuth().build());
  SwaggerModule.setup('docs', app, doc);

  await app.listen(config.get<number>('PORT', 3001));
}
bootstrap();
