import { NestFactory } from '@nestjs/core'
import { ValidationPipe, Logger } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import helmet from 'helmet'
import { AppModule } from './app.module'

async function bootstrap() {
  const logger = new Logger('Bootstrap')
  const app = await NestFactory.create(AppModule)

  // Security
  app.use(helmet())
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',') ?? ['http://localhost:3001'],
    credentials: true,
  })

  // Global prefix
  const prefix = process.env.API_PREFIX ?? 'api/v1'
  app.setGlobalPrefix(prefix)

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
    })
  )

  // Swagger
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('MedJournal API')
      .setDescription('API для электронных журналов учёта')
      .setVersion('1.0')
      .addBearerAuth()
      .build()
    const document = SwaggerModule.createDocument(app, config)
    SwaggerModule.setup('docs', app, document)
    logger.log(`Swagger: http://localhost:${process.env.API_PORT ?? 3000}/docs`)
  }

  const port = process.env.API_PORT ?? 3000
  await app.listen(port)
  logger.log(`API running on http://localhost:${port}/${prefix}`)
}

bootstrap()
