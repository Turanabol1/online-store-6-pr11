import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter.js';
import { TimingInterceptor } from './common/interceptors/timing.interceptor.js';
import { TrimPipe } from './common/pipes/trim.pipe.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // TrimPipe стоїть першим: валідатор бачить уже очищені рядки
  app.useGlobalPipes(
    new TrimPipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new TimingInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('BuildMart API — Будівельні матеріали')
    .setDescription(
      'Технічна документація REST API онлайн-магазину будівельних матеріалів (варіант 6). ' +
        'Адмінські маршрути захищені Bearer JWT: отримайте токен через POST /auth/login.',
    )
    .setVersion('1.0')
    .addTag('Будівельні матеріали', 'Каталог будівельних матеріалів')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/docs-json',
  });

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
