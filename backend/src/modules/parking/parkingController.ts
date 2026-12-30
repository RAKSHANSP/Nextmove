import { NextFunction, Request, Response } from 'express';
import { ParkingService } from './parkingService.js';

export class ParkingController {
  constructor(private readonly service: ParkingService) {}

  getStatus = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.getStatus() });
    } catch (err) {
      next(err);
    }
  };

  getPlatforms = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      res.json({ ok: true, data: this.service.getPlatforms(status) });
    } catch (err) {
      next(err);
    }
  };

  getPlatformById = (req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.getPlatformById(String(req.params.id ?? '')) });
    } catch (err) {
      next(err);
    }
  };

  registerVehicle = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.registerVehicle(req.body ?? {});
      res.status(201).json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  parkVehicle = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.parkVehicle(req.body ?? {});
      res.status(201).json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  retrieveVehicle = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.retrieveVehicle(req.body?.query ?? req.body?.registrationNumber);
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  completeCollection = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.completeCollection() });
    } catch (err) {
      next(err);
    }
  };

  rotateCarousel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.rotate(req.body?.direction ?? req.body?.action, req.body?.platformId);
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  updatePlatformStatus = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = this.service.setPlatformStatus(String(req.params.id ?? ''), req.body?.status);
      res.json({ ok: true, data });
    } catch (err) {
      next(err);
    }
  };

  clearTicket = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      res.json({ ok: true, data: this.service.clearLatestTicket() });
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
