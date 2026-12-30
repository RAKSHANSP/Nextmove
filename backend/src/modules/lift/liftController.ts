import { NextFunction, Request, Response } from 'express';
import { LiftService } from './liftService.js';

export class LiftController {
  constructor(private readonly service: LiftService) {}

  getStatus = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.getStatus() });
    } catch (err) {
      next(err);
    }
  };

  getFloors = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.getAvailableFloors() });
    } catch (err) {
      next(err);
    }
  };

  getQueue = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.getQueue() });
    } catch (err) {
      next(err);
    }
  };

  addFloor = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.addDestinationFloor(req.body?.floor);
      res.status(201).json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  removeFloor = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.removeDestinationFloor(String(req.params.id ?? ''));
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  clearQueue = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.clearQueue();
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  openDoors = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.openDoors();
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  closeDoors = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.closeDoors();
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  toggleHold = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.toggleDoorHold();
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  stepDirection = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const dir = String(req.body?.direction || '').toUpperCase();
      if (dir !== 'UP' && dir !== 'DOWN') {
        res.status(400).json({ ok: false, error: 'direction must be UP or DOWN', code: 'INVALID_DIRECTION' });
        return;
      }
      const data = this.service.stepDirection(dir);
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  pause = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.pauseJourney() });
    } catch (err) {
      next(err);
    }
  };

  resume = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.resumeJourney() });
    } catch (err) {
      next(err);
    }
  };

  cancel = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.cancelJourney() });
    } catch (err) {
      next(err);
    }
  };

  adjustPassengers = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const delta = Number(req.body?.delta ?? 0);
      res.json({ ok: true, data: this.service.adjustPassengers(Number.isFinite(delta) ? delta : 0) });
    } catch (err) {
      next(err);
    }
  };

  triggerEmergency = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const action = typeof req.body?.action === 'string' && req.body.action.trim() ? req.body.action.trim() : 'Emergency Help';
      res.json({ ok: true, data: this.service.triggerEmergency(action) });
    } catch (err) {
      next(err);
    }
  };

  resolveEmergency = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.resolveEmergency() });
    } catch (err) {
      next(err);
    }
  };

  getHistory = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.getHistory() });
    } catch (err) {
      next(err);
    }
  };
}
