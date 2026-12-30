
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';

import { ENV } from './config/env.js';
import { SqliteAdapter } from './db/database.js';
import { initializeDatabaseSchema } from './db/schema.js';
import { seedInitialData } from './db/seed.js';

import { SseHub } from './events/sseHub.js';

import { LiftController } from './modules/lift/liftController.js';
import { LiftRepository } from './modules/lift/liftRepository.js';
import { createLiftRouter } from './modules/lift/liftRoutes.js';
import { LiftService } from './modules/lift/liftService.js';

import { ParkingController } from './modules/parking/parkingController.js';
import { ParkingRepository } from './modules/parking/parkingRepository.js';
import { createParkingRouter } from './modules/parking/parkingRoutes.js';
import { ParkingService } from './modules/parking/parkingService.js';

import { SystemController } from './modules/system/systemController.js';
import { SystemRepository } from './modules/system/systemRepository.js';
import { createSystemRouter } from './modules/system/systemRoutes.js';
import { SystemService } from './modules/system/systemService.js';

import { errorMiddleware } from './utils/errors.js';

export function createApp() {
  // Initialize SQLite database
  const db = new SqliteAdapter(ENV.DB_PATH);

  initializeDatabaseSchema(db);
  seedInitialData(db);

  // Initialize event system
  const sse = new SseHub();

  // Initialize repositories
  const systemRepo = new SystemRepository(db);
  const liftRepo = new LiftRepository(db);
  const parkingRepo = new ParkingRepository(db);

  // Initialize services
  const liftService = new LiftService(liftRepo, systemRepo, sse);
  const parkingService = new ParkingService(parkingRepo, systemRepo, sse);

  const systemService = new SystemService(
    db,
    systemRepo,
    liftService,
    parkingService,
    sse
  );

  // Initialize controllers
  const liftCtrl = new LiftController(liftService);
  const parkingCtrl = new ParkingController(parkingService);

  const systemCtrl = new SystemController(
    systemService,
    liftService,
    parkingService,
    sse
  );

  // Initialize Express
  const app = express();

  // CORS configuration
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);

        const isLocalhost =
          /^https?:\/\/127\.0\.0\.1:\d+$/.test(origin) ||
          /^https?:\/\/localhost:\d+$/.test(origin);

        if (ENV.CORS_ORIGINS.includes(origin) || isLocalhost) {
          return cb(null, true);
        }

        return cb(
          new Error(`CORS origin "${origin}" denied by server policy`)
        );
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '256kb' }));

  // Health check
  app.get('/health', (_req, res) => {
    res.status(200).json({
      ok: true,
      service: 'NEXMOVE',
      status: 'running',
    });
  });

  // Existing API routes
  app.use('/api/lift', createLiftRouter(liftCtrl));
  app.use('/api/parking', createParkingRouter(parkingCtrl));
  app.use('/api', createSystemRouter(systemCtrl));

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({
      ok: false,
      error: 'API route not found',
      code: 'NOT_FOUND',
    });
  });

  // Resolve the frontend production build directory.
  // Compiled backend file: backend/dist/server.js
  // Frontend build: frontend/dist/
  const currentFile = fileURLToPath(import.meta.url);
  const currentDirectory = path.dirname(currentFile);

  const frontendDistPath = path.resolve(
    currentDirectory,
    '../../frontend/dist'
  );

  // Serve React static assets
  app.use(express.static(frontendDistPath));

  // Serve React application for frontend routes
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });

  // Centralized error handler
  app.use(errorMiddleware);

  return { app, db };
}

// Start server
const { app, db } = createApp();

const server = app.listen(ENV.PORT, () => {
  console.log(
    `NEXMOVE Server running on port ${ENV.PORT} (SQLite: ${ENV.DB_PATH})`
  );
});

// Graceful shutdown
function shutdown() {
  console.log('Shutting down NEXMOVE server...');

  server.close(() => {
    db.close();
    process.exit(0);
  });

  server.closeAllConnections();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
