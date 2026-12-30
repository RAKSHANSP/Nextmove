import { SseHub } from '../../events/sseHub.js';
import { HttpError } from '../../utils/errors.js';
import {
  ROTARY_LIMITS,
  VehicleType,
  assertPlatformId,
  assertPositiveNumber,
  assertVehicleType,
  sanitizePlate,
} from '../../utils/validation.js';
import { SystemRepository } from '../system/systemRepository.js';
import { JoinedPlatformRow, ParkingHistoryRow, ParkingRepository } from './parkingRepository.js';

export type RotationDirection = 'IDLE' | 'CLOCKWISE' | 'ANTICLOCKWISE' | 'STOPPED';

export interface RetrievalProcessState {
  active: boolean;
  readyForCollection: boolean;
  platformId: string | null;
  vehiclePlate: string | null;
  bookingId: string | null;
  progressPct: number;
  stageLabel: string;
}

export interface ParkingTicket {
  bookingId: string;
  vehiclePlate: string;
  vehicleType: VehicleType;
  platformId: string;
  entryTime: string;
  estimatedRetrievalSec: number;
}

export interface ParkingStatusSnapshot {
  totalPlatforms: number;
  occupiedCount: number;
  availableCount: number;
  reservedCount: number;
  maintenanceCount: number;
  carouselAngleDeg: number;
  rotationDirection: RotationDirection;
  groundBayPlatformId: string;
  retrievalState: RetrievalProcessState;
  latestTicket: ParkingTicket | null;
  platforms: JoinedPlatformRow[];
  simulationNotice: string;
}

export class ParkingService {
  private carouselAngleDeg = 0;
  private rotationDirection: RotationDirection = 'IDLE';
  private latestTicket: ParkingTicket | null = null;
  private retrievalState: RetrievalProcessState = {
    active: false,
    readyForCollection: false,
    platformId: null,
    vehiclePlate: null,
    bookingId: null,
    progressPct: 0,
    stageLabel: 'Standby at Ground Retrieval Bay',
  };

  private rotationInterval: NodeJS.Timeout | null = null;
  private retrievalInterval: NodeJS.Timeout | null = null;

  constructor(
    private readonly repo: ParkingRepository,
    private readonly systemRepo: SystemRepository,
    private readonly sse: SseHub
  ) {}

  private clearRotationTimer(): void {
    if (this.rotationInterval) {
      clearInterval(this.rotationInterval);
      this.rotationInterval = null;
    }
  }

  private clearRetrievalTimer(): void {
    if (this.retrievalInterval) {
      clearInterval(this.retrievalInterval);
      this.retrievalInterval = null;
    }
  }

  private getGroundBayPlatformId(): string {
    const idx = ((Math.round(-this.carouselAngleDeg / 30) % 12) + 12) % 12;
    return `P${String(idx + 1).padStart(2, '0')}`;
  }

  private broadcast(): ParkingStatusSnapshot {
    const snap = this.getStatus();
    this.sse.broadcast('parking', snap);
    return snap;
  }

  getStatus(): ParkingStatusSnapshot {
    const platforms = this.repo.getAllPlatforms();
    return {
      totalPlatforms: platforms.length,
      occupiedCount: platforms.filter((p) => p.status === 'Occupied').length,
      availableCount: platforms.filter((p) => p.status === 'Available').length,
      reservedCount: platforms.filter((p) => p.status === 'Reserved').length,
      maintenanceCount: platforms.filter((p) => p.status === 'Maintenance').length,
      carouselAngleDeg: this.carouselAngleDeg,
      rotationDirection: this.rotationDirection,
      groundBayPlatformId: this.getGroundBayPlatformId(),
      retrievalState: this.retrievalState,
      latestTicket: this.latestTicket,
      platforms,
      simulationNotice:
        'Automated rotary tower simulation. Mechanical indexing runs purely in software.',
    };
  }

  getPlatforms(filterStatus?: string): JoinedPlatformRow[] {
    const all = this.repo.getAllPlatforms();
    if (!filterStatus) return all;
    const clean = filterStatus.trim().toLowerCase();
    return all.filter((p) => p.status.toLowerCase() === clean);
  }

  getPlatformById(id: string): JoinedPlatformRow {
    const pid = assertPlatformId(id);
    const plat = this.repo.getPlatformById(pid);
    if (!plat) throw new HttpError(404, `Platform ${pid} not found.`, 'PLATFORM_NOT_FOUND');
    return plat;
  }

  getHistory(): ParkingHistoryRow[] {
    return this.repo.getHistory();
  }

  registerVehicle(body: {
    registrationNumber?: unknown;
    vehicleType?: unknown;
    heightM?: unknown;
    lengthM?: unknown;
    weightKg?: unknown;
  }) {
    const plate = sanitizePlate(body.registrationNumber);
    const vehicleType = assertVehicleType(body.vehicleType);
    const heightM = assertPositiveNumber(body.heightM, 'Height (m)', 0.9, 4.0);
    const lengthM = assertPositiveNumber(body.lengthM, 'Length (m)', 2.0, 8.0);
    const weightKg = assertPositiveNumber(body.weightKg, 'Weight (kg)', 400, 5000);

    const dup = this.repo.findActiveBookingByPlate(plate);
    if (dup) {
      throw new HttpError(
        409,
        `Vehicle ${plate} is already parked or reserved on Platform ${dup.platform_id}.`,
        'DUPLICATE_VEHICLE'
      );
    }

    if (
      heightM > ROTARY_LIMITS.maxHeightM ||
      lengthM > ROTARY_LIMITS.maxLengthM ||
      weightKg > ROTARY_LIMITS.maxWeightKg
    ) {
      throw new HttpError(
        400,
        `Exceeds rotary spec limit (Max ${ROTARY_LIMITS.maxHeightM}m H, ${ROTARY_LIMITS.maxLengthM}m L, ${ROTARY_LIMITS.maxWeightKg} kg).`,
        'DIMENSIONS_EXCEEDED'
      );
    }

    const vehicleId = this.repo.upsertVehicle({ plate, vehicleType, heightM, lengthM, weightKg });
    const compatiblePlatforms = this.repo
      .getAllPlatforms()
      .filter((p) => p.status === 'Available' && heightM <= p.maxHeightM && lengthM <= p.maxLengthM && weightKg <= p.maxWeightKg);

    return {
      vehicleId,
      registrationNumber: plate,
      vehicleType,
      heightM,
      lengthM,
      weightKg,
      compatiblePlatforms,
    };
  }

  private animateToPlatform(targetPlatformId: string, onArrived: () => void): void {
    this.clearRotationTimer();
    this.clearRetrievalTimer();
    const targetIdx = Math.max(0, Number.parseInt(targetPlatformId.replace('P', ''), 10) - 1);
    const rel = (((targetIdx * 30 + this.carouselAngleDeg) % 360) + 360) % 360;
    const delta = rel <= 180 ? -rel : 360 - rel;
    const steps = Math.round(Math.abs(delta) / 30);

    if (steps === 0) {
      this.rotationDirection = 'IDLE';
      onArrived();
      return;
    }

    const stepDeg = delta > 0 ? 30 : -30;
    this.rotationDirection = delta > 0 ? 'CLOCKWISE' : 'ANTICLOCKWISE';
    let remaining = steps;
    this.broadcast();

    this.retrievalInterval = setInterval(() => {
      remaining -= 1;
      this.carouselAngleDeg += stepDeg;
      if (this.retrievalState.active) {
        const pct = Math.min(95, Math.round(((steps - remaining) / steps) * 90) + 5);
        this.retrievalState = {
          ...this.retrievalState,
          progressPct: pct,
          stageLabel: `Rotating ${targetPlatformId} down to Ground Retrieval Position...`,
        };
      }
      this.broadcast();

      if (remaining <= 0) {
        this.clearRetrievalTimer();
        this.rotationDirection = 'IDLE';
        onArrived();
      }
    }, 360);
  }

  parkVehicle(body: {
    registrationNumber?: unknown;
    vehicleType?: unknown;
    heightM?: unknown;
    lengthM?: unknown;
    weightKg?: unknown;
    platformId?: unknown;
  }) {
    if (this.retrievalState.active) {
      throw new HttpError(409, `Carousel is busy indexing ${this.retrievalState.platformId}.`, 'CAROUSEL_BUSY');
    }

    const reg = this.registerVehicle(body);
    const platformId = assertPlatformId(body.platformId);
    const plat = this.repo.getPlatformById(platformId);

    if (!plat) {
      throw new HttpError(404, `Platform ${platformId} does not exist.`, 'PLATFORM_NOT_FOUND');
    }
    if (plat.status !== 'Available') {
      throw new HttpError(
        409,
        `Platform ${platformId} is currently ${plat.status}. Choose an Available bay.`,
        'PLATFORM_UNAVAILABLE'
      );
    }

    const bookingId = `NXM-${Math.floor(2000 + Math.random() * 7999)}`;
    const entryTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const targetIdx = plat.slotNumber - 1;
    const rel = (((targetIdx * 30 + this.carouselAngleDeg) % 360) + 360) % 360;
    const steps = Math.round((rel <= 180 ? rel : 360 - rel) / 30);

    const ticket: ParkingTicket = {
      bookingId,
      vehiclePlate: reg.registrationNumber,
      vehicleType: reg.vehicleType,
      platformId,
      entryTime,
      estimatedRetrievalSec: Math.max(15, steps * 5 + 10),
    };

    const notes = `${reg.vehicleType} · ${reg.heightM.toFixed(2)}m × ${reg.lengthM.toFixed(2)}m · ${reg.weightKg}kg`;
    this.repo.assignPlatformAndPark({
      platformId,
      vehicleId: reg.vehicleId,
      plate: reg.registrationNumber,
      vehicleType: reg.vehicleType,
      bookingId,
      parkedAt: entryTime,
      notes,
    });
    this.latestTicket = ticket;
    this.systemRepo.logActivity(
      'Rotary Parking',
      `Parked ${reg.registrationNumber}`,
      `Assigned ${platformId} · ${bookingId}`,
      'success'
    );

    this.animateToPlatform(platformId, () => {
      this.broadcast();
    });

    return { ticket, state: this.broadcast() };
  }

  retrieveVehicle(queryRaw: unknown) {
    const raw = typeof queryRaw === 'string' ? queryRaw : '';
    const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!clean) {
      throw new HttpError(400, 'Enter a vehicle registration number or Booking ID.', 'EMPTY_QUERY');
    }
    if (this.retrievalState.active) {
      throw new HttpError(409, `Carousel is busy retrieving ${this.retrievalState.platformId}.`, 'CAROUSEL_BUSY');
    }

    const match = this.repo.findByLookupQuery(clean);
    if (!match) {
      throw new HttpError(
        404,
        `No vehicle or booking found matching "${raw}". Try TN01AB1234, TN02CD5678, or NXM-1042.`,
        'VEHICLE_NOT_FOUND'
      );
    }
    if (match.status !== 'Occupied') {
      throw new HttpError(
        409,
        `Platform ${match.id} is ${match.status}. Only Occupied platforms can be retrieved.`,
        'NOT_OCCUPIED'
      );
    }

    this.retrievalState = {
      active: true,
      readyForCollection: false,
      platformId: match.id,
      vehiclePlate: match.vehiclePlate ?? '',
      bookingId: match.bookingId ?? '',
      progressPct: 12,
      stageLabel: `Rotating ${match.id} (${match.vehiclePlate}) toward Ground Retrieval Position...`,
    };
    this.systemRepo.logActivity(
      'Rotary Parking',
      `Retrieving ${match.vehiclePlate}`,
      `Indexing ${match.id} to ground position`,
      'info'
    );
    this.broadcast();

    this.animateToPlatform(match.id, () => {
      this.retrievalState = {
        active: false,
        readyForCollection: true,
        platformId: match.id,
        vehiclePlate: match.vehiclePlate ?? '',
        bookingId: match.bookingId ?? '',
        progressPct: 100,
        stageLabel: `Vehicle Ready for Collection · ${match.vehiclePlate} docked at Ground Bay`,
      };
      this.broadcast();
    });

    return this.getStatus();
  }

  completeCollection(): ParkingStatusSnapshot {
    if (!this.retrievalState.readyForCollection || !this.retrievalState.platformId) {
      throw new HttpError(409, 'No vehicle is currently awaiting collection at Ground Bay.', 'NO_ACTIVE_COLLECTION');
    }
    const { platformId, bookingId, vehiclePlate } = this.retrievalState;
    const plat = this.repo.getPlatformById(platformId);
    this.repo.releaseBooking({
      platformId,
      bookingId: bookingId || plat?.bookingId || 'NXM-REL',
      plate: vehiclePlate || plat?.vehiclePlate || 'UNKNOWN',
      vehicleType: plat?.vehicleType || 'Sedan',
    });
    this.retrievalState = {
      active: false,
      readyForCollection: false,
      platformId: null,
      vehiclePlate: null,
      bookingId: null,
      progressPct: 0,
      stageLabel: 'Standby at Ground Retrieval Bay',
    };
    this.systemRepo.logActivity(
      'Rotary Parking',
      `Collection Complete (${vehiclePlate})`,
      `Platform ${platformId} released to Available`,
      'success'
    );
    return this.broadcast();
  }

  rotate(action: unknown, rawPlatformId?: unknown): ParkingStatusSnapshot {
    const cmd = typeof action === 'string' ? action.trim().toUpperCase() : '';
    if (cmd === 'STOP') {
      this.clearRotationTimer();
      this.rotationDirection = 'STOPPED';
      this.systemRepo.logActivity(
        'Rotary Parking',
        'Carousel Stopped',
        `Aligned near ${this.getGroundBayPlatformId()}`,
        'info'
      );
      return this.broadcast();
    }

    if (this.retrievalState.active) {
      throw new HttpError(409, 'Wait until active vehicle retrieval completes.', 'CAROUSEL_BUSY');
    }

    if (cmd === 'INDEX') {
      const pid = assertPlatformId(rawPlatformId);
      this.animateToPlatform(pid, () => {
        this.systemRepo.logActivity('Rotary Parking', `Indexed ${pid}`, 'Platform moved to Ground Bay', 'info');
        this.broadcast();
      });
      return this.getStatus();
    }

    if (cmd !== 'CLOCKWISE' && cmd !== 'ANTICLOCKWISE') {
      throw new HttpError(400, 'Rotation action must be CLOCKWISE, ANTICLOCKWISE, STOP, or INDEX.', 'INVALID_ROTATION');
    }

    if (this.rotationDirection !== 'IDLE' && this.rotationDirection !== 'STOPPED' && this.rotationDirection !== cmd) {
      throw new HttpError(
        409,
        `Click Stop before reversing from ${this.rotationDirection} to ${cmd}.`,
        'CONFLICTING_ROTATION'
      );
    }

    if (this.rotationDirection === cmd) return this.getStatus();

    this.clearRotationTimer();
    this.rotationDirection = cmd;
    const stepDeg = cmd === 'CLOCKWISE' ? 30 : -30;
    this.carouselAngleDeg += stepDeg;
    this.systemRepo.logActivity('Rotary Parking', `Rotate ${cmd}`, 'Manual carousel rotation enabled', 'info');
    this.broadcast();

    this.rotationInterval = setInterval(() => {
      this.carouselAngleDeg += stepDeg;
      this.broadcast();
    }, 650);

    return this.getStatus();
  }

  setPlatformStatus(id: string, nextStatus: unknown): ParkingStatusSnapshot {
    const pid = assertPlatformId(id);
    if (nextStatus !== 'Available' && nextStatus !== 'Maintenance') {
      throw new HttpError(400, 'Operator platform status can only toggle Available or Maintenance.', 'INVALID_STATUS');
    }
    const plat = this.repo.getPlatformById(pid);
    if (!plat) throw new HttpError(404, `Platform ${pid} not found.`, 'PLATFORM_NOT_FOUND');
    if (plat.status === 'Occupied' || plat.status === 'Reserved') {
      throw new HttpError(409, `Cannot change ${pid} while status is ${plat.status}.`, 'BAY_IN_USE');
    }
    this.repo.setPlatformMaintenance(
      pid,
      nextStatus,
      nextStatus === 'Maintenance' ? 'Operator Inspection Lockout' : null
    );
    this.systemRepo.logActivity(
      'Rotary Parking',
      `Platform ${pid} -> ${nextStatus}`,
      'Updated via platform inspector',
      nextStatus === 'Maintenance' ? 'warning' : 'success'
    );
    return this.broadcast();
  }

  clearLatestTicket(): ParkingStatusSnapshot {
    this.latestTicket = null;
    return this.broadcast();
  }

  resetRuntime(): void {
    this.clearRotationTimer();
    this.clearRetrievalTimer();
    this.carouselAngleDeg = 0;
    this.rotationDirection = 'IDLE';
    this.latestTicket = null;
    this.retrievalState = {
      active: false,
      readyForCollection: false,
      platformId: null,
      vehiclePlate: null,
      bookingId: null,
      progressPct: 0,
      stageLabel: 'Standby at Ground Retrieval Bay',
    };
  }
}
