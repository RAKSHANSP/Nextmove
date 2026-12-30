import { NextFunction, Request, Response } from 'express';
import { SseHub } from '../../events/sseHub.js';
import { LiftService } from '../lift/liftService.js';
import { ParkingService } from '../parking/parkingService.js';
import { SystemService } from './systemService.js';

export class SystemController {
  constructor(
    private readonly service: SystemService,
    private readonly liftService: LiftService,
    private readonly parkingService: ParkingService,
    private readonly sse: SseHub
  ) {}

  getHealth = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json(this.service.getHealth());
    } catch (err) {
      next(err);
    }
  };

  getStats = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.getDashboardStats() });
    } catch (err) {
      next(err);
    }
  };

  getActivity = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const limit = Number.parseInt(String(req.query.limit ?? '30'), 10);
      res.json({ ok: true, data: this.service.getRecentActivity(Number.isFinite(limit) ? limit : 30) });
    } catch (err) {
      next(err);
    }
  };

  resetSystem = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.resetDemoDatabase();
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  streamEvents = (_req: Request, res: Response): void => {
    this.sse.addClient(res, {
      lift: this.liftService.getStatus(),
      parking: this.parkingService.getStatus(),
    });
  };
}
