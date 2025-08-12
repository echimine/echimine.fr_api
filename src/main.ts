import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { join } from 'path';
import * as express from 'express';
async function bootstrap() {
  const env = process.env.NODE_ENV;
  const app = await NestFactory.create(AppModule);
  app.use('/uploads', express.static(join(__dirname, '..', 'uploads')));
  app.setGlobalPrefix('api');
  app.enableVersioning({
    defaultVersion: '1',
    type: VersioningType.URI,
  });

  // swagger config
  if (env !== 'production') {
    const config = new DocumentBuilder()
      .addBearerAuth()
      .setTitle('API echimine.fr')
      .setDescription("Documentation de l'api de echimine.fr")
      .setVersion('1')
      .build();
    const documentFactory = () => SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, documentFactory);
  }
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // enlève les champs inconnus
      forbidNonWhitelisted: true, // lève une erreur si un champ inconnu est présent
      transform: true, // transforme le payload en DTO automatiquement
    }),
  );
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
