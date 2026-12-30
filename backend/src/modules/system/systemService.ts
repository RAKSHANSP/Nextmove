import { DatabaseAdapter } from '../../db/database.js';
import { seedInitialData } from '../../db/seed.js';
import { SseHub } from '../../events/sseHub.js';
import { LiftService } from '../lift/liftService.js';
import { ParkingService } from '../parking/parkingService.js';
import { SystemRepository } from './systemRepository.js';

export class SystemService {
  private readonly startTime = Date.now();

  constructor(
    private readonly db: DatabaseAdapter,
    private readonly repo: SystemRepository,
    private readonly liftService: LiftService,
    private readonly parkingService: ParkingService,
    private readonly sse: SseHub
  ) {}

  getHealth() {
    return {
      ok: true,
      service: 'nexmove-backend',
      database: 'sqlite',
      uptimeSec: Math.round((Date.now() - this.startTime) / 1000),
      timestamp: new Date().toISOString(),
    };
  }

  getDashboardStats() {
    const lift = this.liftService.getStatus();
    const parking = this.parkingService.getStatus();
    return {
      lift: {
        id: lift.liftId,
        currentFloor: lift.currentFloor,
        operatingStatus: lift.operatingStatus,
        journeyStatus: lift.journeyStatus,
        queuedStopsCount: lift.queuedStops.length + (lift.confirmedDestination ? 1 : 0),
        completedStopsToday: lift.totalStops,
      },
      parking: {
        totalPlatforms: parking.totalPlatforms,
        occupied: parking.occupiedCount,
        available: parking.availableCount,
        reserved: parking.reservedCount,
        maintenance: parking.maintenanceCount,
        groundBayPlatformId: parking.groundBayPlatformId,
        rotationDirection: parking.rotationDirection,
      },
      timestamp: new Date().toISOString(),
    };
  }

  getRecentActivity(limit = 30) {
    return this.repo.getRecentActivities(limit);
  }

  resetDemoDatabase() {
    this.liftService.cancelJourney();
    this.parkingService.resetRuntime();
    this.db.transaction(() => {
      this.db.exec(`
        DELETE FROM lift_queues;
        DELETE FROM lift_journey_history;
        DELETE FROM lifts;
        DELETE FROM parking_bookings;
        DELETE FROM parking_history;
        DELETE FROM vehicles;
        DELETE FROM parking_platforms;
        DELETE FROM system_activity;
      `);
    });
    seedInitialData(this.db);
    const snapshot = {
      lift: this.liftService.getStatus(),
      parking: this.parkingService.getStatus(),
    };
    this.sse.broadcast('snapshot', snapshot);
    return snapshot;
  }
}
