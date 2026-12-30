import { Router } from 'express';
import { LiftController } from './liftController.js';

export function createLiftRouter(ctrl: LiftController): Router {
  const router = Router();
  router.get('/status', ctrl.getStatus);
  router.get('/floors', ctrl.getFloors);
  router.get('/queue', ctrl.getQueue);
  router.post('/queue', ctrl.addFloor);
  router.delete('/queue/:id', ctrl.removeFloor);
  router.delete('/queue', ctrl.clearQueue);
  router.post('/doors/open', ctrl.openDoors);
  router.post('/doors/close', ctrl.closeDoors);
  router.post('/hold', ctrl.toggleHold);
  router.post('/step', ctrl.stepDirection);
  router.post('/pause', ctrl.pause);
  router.post('/resume', ctrl.resume);
  router.post('/cancel', ctrl.cancel);
  router.post('/passengers', ctrl.adjustPassengers);
  router.post('/emergency', ctrl.triggerEmergency);
  router.delete('/emergency', ctrl.resolveEmergency);
  router.get('/history', ctrl.getHistory);
  return router;
}
