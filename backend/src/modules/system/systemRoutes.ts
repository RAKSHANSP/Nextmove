import { Router } from 'express';
import { SystemController } from './systemController.js';

export function createSystemRouter(ctrl: SystemController): Router {
  const router = Router();
  router.get('/health', ctrl.getHealth);
  router.get('/dashboard/stats', ctrl.getStats);
  router.get('/dashboard/activity', ctrl.getActivity);
  router.get('/events', ctrl.streamEvents);
  router.post('/system/reset', ctrl.resetSystem);
  return router;
}
