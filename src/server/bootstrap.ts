import 'reflect-metadata';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { ArgumentsHost, Catch, ExceptionFilter, NotFoundException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

dotenv.config();

@Catch(NotFoundException)
class SpaFallbackFilter implements ExceptionFilter {
  constructor(private readonly indexHtmlPath: string) {}

  catch(exception: NotFoundException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    // SPA fallback for Angular client-side routes (never intercepts /api/*)
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      res.sendFile(this.indexHtmlPath);
      return;
    }

    res.status(exception.getStatus()).json(exception.getResponse());
  }
}

export async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use(express.json({ limit: '20mb' }));
  expressApp.use(express.urlencoded({ extended: true, limit: '20mb' }));

  const rootDir = process.cwd();
  const browserDistPath = path.join(rootDir, 'dist', 'browser');
  const fallbackDistPath = path.join(rootDir, 'dist');
  const distPath = fs.existsSync(path.join(browserDistPath, 'index.html'))
    ? browserDistPath
    : fallbackDistPath;

  app.useStaticAssets(distPath);
  app.useGlobalFilters(new SpaFallbackFilter(path.join(distPath, 'index.html')));

  await app.init();

  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Who Owns What (Angular 22 + NestJS) server running on port ${port}`);
}
