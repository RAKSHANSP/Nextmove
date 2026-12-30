import { Router } from 'express';
import { ParkingController } from './parkingController.js';

export function createParkingRouter(ctrl: ParkingController): Router {
  const router = Router();
  router.get('/status', ctrl.getStatus);
  router.get('/platforms', ctrl.getPlatforms);
  router.get('/platforms/:id', ctrl.getPlatformById);
  router.patch('/platforms/:id/status', ctrl.updatePlatformStatus);
  router.post('/vehicles', ctrl.registerVehicle);
  router.post('/park', ctrl.parkVehicle);
  router.post('/retrieve', ctrl.retrieveVehicle);
  router.post('/retrieve/complete', ctrl.completeCollection);
  router.post('/rotate', ctrl.rotateCarousel);
  router.delete('/ticket', ctrl.clearTicket);
  router.get('/history', ctrl.getHistory);
  return router;
}
