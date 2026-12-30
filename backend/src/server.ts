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
  const db = new SqliteAdapter(ENV.DB_PATH);
  initializeDatabaseSchema(db);
  seedInitialData(db);

  const sse = new SseHub();
  const systemRepo = new SystemRepository(db);
  const liftRepo = new LiftRepository(db);
  const parkingRepo = new ParkingRepository(db);

  const liftService = new LiftService(liftRepo, systemRepo, sse);
  const parkingService = new ParkingService(parkingRepo, systemRepo, sse);
  const systemService = new SystemService(db, systemRepo, liftService, parkingService, sse);

  const liftCtrl = new LiftController(liftService);
  const parkingCtrl = new ParkingController(parkingService);
  const systemCtrl = new SystemController(systemService, liftService, parkingService, sse);

  const app = express();
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (ENV.CORS_ORIGINS.includes(origin) || /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) {
          return cb(null, true);
        }
        return cb(new Error(`CORS origin "${origin}" denied by server policy`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '256kb' }));

  app.use('/api/lift', createLiftRouter(liftCtrl));
  app.use('/api/parking', createParkingRouter(parkingCtrl));
  app.use('/api', createSystemRouter(systemCtrl));

  app.use((_req, res) => {
    res.status(404).json({ ok: false, error: 'API route not found', code: 'NOT_FOUND' });
  });

  app.use(errorMiddleware);

  return { app, db };
}

const { app, db } = createApp();
const server = app.listen(ENV.PORT, () => {
  console.log(`NEXMOVE Backend running on http://localhost:${ENV.PORT} (SQLite: ${ENV.DB_PATH})`);
});

function shutdown() {
  server.closeAllConnections();
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
