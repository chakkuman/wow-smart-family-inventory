import { bootstrap } from './dist/server/bootstrap.js';

bootstrap().catch((err) => {
  console.error('Failed to start NestJS server:', err);
  process.exit(1);
});
