import { SseHub } from '../../events/sseHub.js';
import { HttpError } from '../../utils/errors.js';
import {
  FLOOR_ASC,
  FloorId,
  LIFT_FLOORS,
  assertFloorId,
} from '../../utils/validation.js';
import { SystemRepository } from '../system/systemRepository.js';
import { LiftHistoryRow, LiftRepository, LiftRow } from './liftRepository.js';

export interface LiftSnapshot {
  liftId: string;
  currentFloor: FloorId;
  selectedDestination: FloorId | null;
  confirmedDestination: FloorId | null;
  queuedStops: FloorId[];
  completedStops: FloorId[];
  journeySequence: FloorId[];
  journeyStatus: 'IDLE' | 'RUNNING' | 'PAUSED' | 'COMPLETED';
  boardingMessage: string | null;
  operatingStatus: string;
  direction: 'UP' | 'DOWN' | 'IDLE';
  doorStatus: 'Open' | 'Closed' | 'Opening' | 'Closing' | 'Held Open';
  passengerCount: number;
  maxPassengers: number;
  waitingPassengers: number;
  avgWaitingTimeSec: number;
  loadKg: number;
  maxLoadKg: number;
  etaSeconds: number;
  totalStops: number;
  emergencyActive: boolean;
  emergencyType: string | null;
  doorHoldActive: boolean;
  simulationNotice: string;
}

export class LiftService {
  private readonly liftId = 'LIFT-01';
  private legTimer: NodeJS.Timeout | null = null;
  private dwellTimer: NodeJS.Timeout | null = null;
  private closingTickPending = false;

  constructor(
    private readonly repo: LiftRepository,
    private readonly systemRepo: SystemRepository,
    private readonly sse: SseHub
  ) {
    // Recover any active persistent FIFO journey after server restart!
    const lift = this.repo.getLift(this.liftId);
    const queue = this.repo.getQueueRows(this.liftId);
    if (lift.journey_status === 'RUNNING' && (queue.some((q) => q.status === 'ACTIVE') || queue.length > 0)) {
      if (!lift.active_destination && queue.length > 0) {
        this.repo.setQueueItemStatus(queue[0].id, 'ACTIVE');
        this.repo.updateLift(this.liftId, { active_destination: queue[0].floor_id });
      }
      this.scheduleActiveLeg();
    }
  }

  private floorIndex(floorId: FloorId): number {
    return LIFT_FLOORS.find((f) => f.id === floorId)?.levelIndex ?? 1;
  }

  private computeTotalEta(startFloor: FloorId, active: FloorId | null, upcoming: FloorId[]): number {
    const legs = active ? [active, ...upcoming] : upcoming;
    if (legs.length === 0) return 0;
    let cursor = this.floorIndex(startFloor);
    let secs = 0;
    for (const f of legs) {
      const idx = this.floorIndex(f);
      secs += Math.abs(idx - cursor) * 2 + 2;
      cursor = idx;
    }
    return Math.max(2, secs - 2);
  }

  private clearTimers(): void {
    if (this.legTimer) {
      clearInterval(this.legTimer);
      this.legTimer = null;
    }
    if (this.dwellTimer) {
      clearTimeout(this.dwellTimer);
      this.dwellTimer = null;
    }
    this.closingTickPending = false;
  }

  private broadcastState(): LiftSnapshot {
    const snap = this.getStatus();
    this.sse.broadcast('lift', snap);
    return snap;
  }

  getAvailableFloors() {
    return LIFT_FLOORS;
  }

  getStatus(): LiftSnapshot {
    const lift: LiftRow = this.repo.getLift(this.liftId);
    const queueRows = this.repo.getQueueRows(this.liftId);
    const activeRow = queueRows.find((r) => r.status === 'ACTIVE');
    const pendingRows = queueRows.filter((r) => r.status === 'PENDING');
    const completedRows = this.repo.getJourneyStops(this.liftId, lift.current_journey_id);

    const completedStops = completedRows.map((c) => c.to_floor as FloorId);
    const confirmedDestination = activeRow ? activeRow.floor_id : lift.active_destination;
    const queuedStops = pendingRows.map((r) => r.floor_id);

    // Reconstruct exact chronological FIFO journeySequence (Completed -> Active -> Pending)
    const sequenceSet: FloorId[] = [];
    for (const f of completedStops) {
      if (!sequenceSet.includes(f)) sequenceSet.push(f);
    }
    if (confirmedDestination && !sequenceSet.includes(confirmedDestination)) {
      sequenceSet.push(confirmedDestination);
    }
    for (const f of queuedStops) {
      if (!sequenceSet.includes(f)) sequenceSet.push(f);
    }

    return {
      liftId: lift.id,
      currentFloor: lift.current_floor,
      selectedDestination: pendingRows[pendingRows.length - 1]?.floor_id ?? confirmedDestination ?? null,
      confirmedDestination,
      queuedStops,
      completedStops,
      journeySequence: sequenceSet,
      journeyStatus: lift.journey_status,
      boardingMessage: lift.boarding_message,
      operatingStatus: lift.operating_status,
      direction: lift.direction,
      doorStatus: lift.door_status,
      passengerCount: lift.passenger_count,
      maxPassengers: lift.max_passengers,
      waitingPassengers: lift.waiting_passengers,
      avgWaitingTimeSec: lift.avg_waiting_time_sec,
      loadKg: lift.load_kg,
      maxLoadKg: lift.max_load_kg,
      etaSeconds: lift.eta_seconds,
      totalStops: lift.total_stops,
      emergencyActive: Boolean(lift.emergency_active),
      emergencyType: lift.emergency_type,
      doorHoldActive: Boolean(lift.door_hold_active),
      simulationNotice:
        'Frontend/backend software simulation only. Does not control physical elevator hardware.',
    };
  }

  getQueue() {
    const snap = this.getStatus();
    return {
      liftId: snap.liftId,
      activeDestination: snap.confirmedDestination,
      upcomingQueue: snap.queuedStops,
      completedStops: snap.completedStops,
      journeySequence: snap.journeySequence,
      journeyStatus: snap.journeyStatus,
      etaSeconds: snap.etaSeconds,
    };
  }

  getHistory(): LiftHistoryRow[] {
    return this.repo.getHistory(this.liftId);
  }

  /**
   * Add floor into persistent SQLite FIFO queue.
   * First selection automatically activates and starts the simulation;
   * subsequent selections append strictly in user selection order (never sorted).
   */
  addDestinationFloor(rawFloor: unknown): LiftSnapshot {
    const floor = assertFloorId(rawFloor);
    const lift = this.repo.getLift(this.liftId);

    if (lift.emergency_active) {
      throw new HttpError(409, 'Emergency hold active. Resolve emergency state before selecting floors.', 'EMERGENCY_HOLD');
    }

    const queue = this.repo.getQueueRows(this.liftId);
    const activeRow = queue.find((r) => r.status === 'ACTIVE');
    const pendingRows = queue.filter((r) => r.status === 'PENDING');

    if (activeRow?.floor_id === floor) {
      throw new HttpError(409, `Floor ${floor} is currently the active destination.`, 'DUPLICATE_ACTIVE_FLOOR');
    }
    const dupIdx = pendingRows.findIndex((r) => r.floor_id === floor);
    if (dupIdx !== -1) {
      throw new HttpError(
        409,
        `Floor ${floor} is already in the FIFO queue at position #${dupIdx + 1}.`,
        'DUPLICATE_QUEUED_FLOOR'
      );
    }

    // Starting a brand-new journey if IDLE, COMPLETED, or no active destination
    if (lift.journey_status === 'IDLE' || lift.journey_status === 'COMPLETED' || !activeRow) {
      this.clearTimers();
      this.repo.clearAllQueue(this.liftId);
      const journeyId = `JRN-${Date.now().toString(36).toUpperCase()}`;
      this.repo.enqueueFloor(this.liftId, journeyId, floor, 1, 'ACTIVE');
      const eta = this.computeTotalEta(lift.current_floor, floor, []);

      this.repo.updateLift(this.liftId, {
        current_journey_id: journeyId,
        active_destination: floor,
        journey_status: 'RUNNING',
        door_hold_active: 0,
        boarding_message: null,
        eta_seconds: eta,
      });

      this.systemRepo.logActivity(
        'Smart Lift',
        `Auto-Dispatch -> Floor ${floor}`,
        `Initiated FIFO journey ${journeyId}`,
        'info'
      );
      this.broadcastState();
      this.scheduleActiveLeg();
      return this.getStatus();
    }

    // Appending strictly in FIFO insertion order while RUNNING or PAUSED
    const journeyId = lift.current_journey_id ?? `JRN-${Date.now().toString(36).toUpperCase()}`;
    const seqOrder = this.repo.getNextSeqOrder(this.liftId, journeyId);
    this.repo.enqueueFloor(this.liftId, journeyId, floor, seqOrder, 'PENDING');
    const updatedQueue = this.repo.getQueueRows(this.liftId).filter((r) => r.status === 'PENDING').map((r) => r.floor_id);
    const eta = this.computeTotalEta(lift.current_floor, activeRow.floor_id, updatedQueue);
    this.repo.updateLift(this.liftId, { eta_seconds: eta, boarding_message: null });

    this.systemRepo.logActivity(
      'Smart Lift',
      `Queued Floor ${floor}`,
      `Appended to FIFO queue #${updatedQueue.length}`,
      'info'
    );
    return this.broadcastState();
  }

  removeDestinationFloor(idOrFloor: string): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    const queue = this.repo.getQueueRows(this.liftId);
    const clean = idOrFloor.trim().toUpperCase();
    const active = queue.find((r) => r.status === 'ACTIVE');

    if (active && active.floor_id === clean) {
      throw new HttpError(
        409,
        `Floor ${clean} is currently active in transit. Pause or Cancel journey instead.`,
        'ACTIVE_STOP_LOCKED'
      );
    }

    const removed = this.repo.deleteQueueItemByIdOrFloor(this.liftId, idOrFloor);
    if (removed === 0) {
      throw new HttpError(404, `Floor "${idOrFloor}" was not found in upcoming FIFO destinations.`, 'QUEUE_ITEM_NOT_FOUND');
    }

    const nextPending = this.repo.getQueueRows(this.liftId).filter((r) => r.status === 'PENDING').map((r) => r.floor_id);
    const eta = this.computeTotalEta(lift.current_floor, active?.floor_id ?? null, nextPending);
    this.repo.updateLift(this.liftId, { eta_seconds: eta });
    this.systemRepo.logActivity('Smart Lift', `Removed Floor ${clean}`, 'Updated pending FIFO queue', 'info');
    return this.broadcastState();
  }

  clearQueue(): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    if (lift.journey_status === 'RUNNING') {
      const pending = this.repo.clearPendingQueue(this.liftId);
      const eta = this.computeTotalEta(lift.current_floor, lift.active_destination, []);
      this.repo.updateLift(this.liftId, { eta_seconds: eta });
      this.systemRepo.logActivity(
        'Smart Lift',
        'Pending Queue Cleared',
        `Removed ${pending} upcoming stops; completing active leg`,
        'warning'
      );
      return this.broadcastState();
    }

    this.clearTimers();
    this.repo.clearAllQueue(this.liftId);
    this.repo.updateLift(this.liftId, {
      active_destination: null,
      current_journey_id: null,
      journey_status: 'IDLE',
      boarding_message: null,
      direction: 'IDLE',
      eta_seconds: 0,
      operating_status: lift.door_status === 'Open' ? 'Doors Open' : 'Standby',
    });
    this.systemRepo.logActivity('Smart Lift', 'Queue Cleared', 'All queued stops cleared cleanly', 'info');
    return this.broadcastState();
  }

  openDoors(): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    if (
      lift.operating_status === 'Moving Up' ||
      lift.operating_status === 'Moving Down' ||
      lift.operating_status === 'Doors Closing'
    ) {
      throw new HttpError(
        409,
        'Safety Interlock: Doors cannot open while LIFT-01 cabin is moving.',
        'DOOR_MOVING_INTERLOCK'
      );
    }
    this.repo.updateLift(this.liftId, {
      door_status: lift.door_hold_active ? 'Held Open' : 'Open',
      operating_status: lift.emergency_active ? 'Emergency Hold' : lift.door_hold_active ? 'Door Hold' : 'Doors Open',
    });
    this.systemRepo.logActivity('Smart Lift', 'Doors Opened', `Cabin at Floor ${lift.current_floor}`, 'info');
    return this.broadcastState();
  }

  closeDoors(): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    if (lift.emergency_active) {
      throw new HttpError(
        409,
        'Emergency Hold active: doors remain unlocked until emergency state is cleared.',
        'EMERGENCY_DOOR_LOCK'
      );
    }
    this.repo.updateLift(this.liftId, {
      door_hold_active: 0,
      door_status: 'Closed',
      operating_status: lift.journey_status === 'RUNNING' ? lift.operating_status : 'Standby',
    });
    this.systemRepo.logActivity('Smart Lift', 'Doors Closed', `Cabin secured at Floor ${lift.current_floor}`, 'info');
    return this.broadcastState();
  }

  toggleDoorHold(): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    if (lift.operating_status === 'Moving Up' || lift.operating_status === 'Moving Down') {
      throw new HttpError(409, 'Door Hold cannot engage while cabin is moving.', 'HOLD_WHILE_MOVING');
    }
    const nextHold = lift.door_hold_active ? 0 : 1;
    this.repo.updateLift(this.liftId, {
      door_hold_active: nextHold,
      door_status: nextHold ? 'Held Open' : 'Open',
      operating_status: nextHold ? 'Door Hold' : 'Doors Open',
    });
    this.systemRepo.logActivity(
      'Smart Lift',
      nextHold ? 'Door Hold Engaged' : 'Door Hold Released',
      `Floor ${lift.current_floor}`,
      'info'
    );
    return this.broadcastState();
  }

  stepDirection(direction: 'UP' | 'DOWN'): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    if (lift.emergency_active) {
      throw new HttpError(409, 'Emergency hold active.', 'EMERGENCY_HOLD');
    }
    if (lift.journey_status === 'RUNNING') {
      throw new HttpError(409, 'Pause or cancel the active FIFO journey before stepping manually.', 'JOURNEY_ACTIVE');
    }
    const curIdx = this.floorIndex(lift.current_floor);
    const nextIdx = direction === 'UP' ? curIdx + 1 : curIdx - 1;
    if (nextIdx < 0 || nextIdx >= FLOOR_ASC.length) {
      throw new HttpError(
        400,
        `Shaft boundary reached (${direction === 'UP' ? 'Floor 10 Top' : 'Basement B1 Bottom'}).`,
        'SHAFT_BOUNDARY'
      );
    }
    return this.addDestinationFloor(FLOOR_ASC[nextIdx].id);
  }

  pauseJourney(): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    if (lift.journey_status !== 'RUNNING') {
      throw new HttpError(409, 'Sequential journey is not currently running.', 'NOT_RUNNING');
    }
    this.clearTimers();
    this.repo.updateLift(this.liftId, {
      journey_status: 'PAUSED',
      direction: 'IDLE',
      operating_status: 'Paused',
    });
    this.systemRepo.logActivity('Smart Lift', 'Journey Paused', `Paused at Floor ${lift.current_floor}`, 'warning');
    return this.broadcastState();
  }

  resumeJourney(): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    if (lift.emergency_active) {
      throw new HttpError(409, 'Resolve emergency hold before resuming.', 'EMERGENCY_HOLD');
    }
    if (lift.journey_status !== 'PAUSED') {
      throw new HttpError(409, 'Journey is not paused.', 'NOT_PAUSED');
    }
    const queue = this.repo.getQueueRows(this.liftId);
    let active = queue.find((r) => r.status === 'ACTIVE');
    const pending = queue.filter((r) => r.status === 'PENDING');

    if (!active && pending.length > 0) {
      this.repo.setQueueItemStatus(pending[0].id, 'ACTIVE');
      active = { ...pending[0], status: 'ACTIVE' };
    }
    if (!active) {
      this.repo.updateLift(this.liftId, {
        active_destination: null,
        journey_status: 'COMPLETED',
        operating_status: 'Doors Open',
      });
      return this.broadcastState();
    }

    this.repo.updateLift(this.liftId, {
      active_destination: active.floor_id,
      journey_status: 'RUNNING',
      door_hold_active: 0,
    });
    this.systemRepo.logActivity('Smart Lift', 'Journey Resumed', `Continuing toward Floor ${active.floor_id}`, 'info');
    this.broadcastState();
    this.scheduleActiveLeg();
    return this.getStatus();
  }

  cancelJourney(): LiftSnapshot {
    this.clearTimers();
    const lift = this.repo.getLift(this.liftId);
    this.repo.clearAllQueue(this.liftId);
    this.repo.updateLift(this.liftId, {
      active_destination: null,
      current_journey_id: null,
      journey_status: 'IDLE',
      boarding_message: null,
      operating_status: 'Standby',
      direction: 'IDLE',
      eta_seconds: 0,
    });
    this.systemRepo.logActivity('Smart Lift', 'Journey Cancelled', `Halted at Floor ${lift.current_floor}`, 'warning');
    return this.broadcastState();
  }

  adjustPassengers(delta: number): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    const nextPax = Math.max(0, Math.min(lift.max_passengers + 2, lift.passenger_count + delta));
    const nextLoad = nextPax * 76;
    this.repo.updateLift(this.liftId, {
      passenger_count: nextPax,
      load_kg: nextLoad,
    });
    return this.broadcastState();
  }

  triggerEmergency(action: string): LiftSnapshot {
    this.clearTimers();
    const lift = this.repo.getLift(this.liftId);
    const hasPending = this.repo.getQueueRows(this.liftId).length > 0;
    this.repo.updateLift(this.liftId, {
      emergency_active: 1,
      emergency_type: action,
      journey_status: hasPending ? 'PAUSED' : 'IDLE',
      direction: 'IDLE',
      operating_status: 'Emergency Hold',
      door_status: lift.operating_status.startsWith('Moving') ? 'Open' : lift.door_status,
      door_hold_active: 1,
    });
    this.systemRepo.logActivity(
      'Safety',
      `Simulated Emergency: ${action}`,
      'Confirmed UI simulation (no external services contacted)',
      'emergency'
    );
    return this.broadcastState();
  }

  resolveEmergency(): LiftSnapshot {
    const lift = this.repo.getLift(this.liftId);
    const queue = this.repo.getQueueRows(this.liftId);
    this.repo.updateLift(this.liftId, {
      emergency_active: 0,
      emergency_type: null,
      door_hold_active: 0,
      journey_status: queue.length > 0 ? 'PAUSED' : 'IDLE',
      operating_status: queue.length > 0 ? 'Paused' : 'Standby',
    });
    this.systemRepo.logActivity('Safety', 'Emergency Simulation Cleared', `Floor ${lift.current_floor}`, 'success');
    return this.broadcastState();
  }

  private scheduleActiveLeg(): void {
    this.clearTimers();
    const startSnap = this.repo.getLift(this.liftId);
    const queue = this.repo.getQueueRows(this.liftId);
    const activeRow = queue.find((r) => r.status === 'ACTIVE');

    if (startSnap.emergency_active || startSnap.journey_status !== 'RUNNING' || !activeRow) {
      return;
    }

    const startIdx = this.floorIndex(startSnap.current_floor);
    const targetFloor = activeRow.floor_id;
    const targetIdx = this.floorIndex(targetFloor);

    const completeCurrentStop = () => {
      const curr = this.repo.getLift(this.liftId);
      const qRows = this.repo.getQueueRows(this.liftId);
      const currentActive = qRows.find((r) => r.status === 'ACTIVE');
      if (curr.emergency_active || curr.journey_status !== 'RUNNING' || !currentActive) return;

      const deltaPax =
        curr.passenger_count >= 10 ? -2 : curr.passenger_count <= 2 ? 2 : curr.total_stops % 2 === 0 ? 1 : -1;
      const nextPax = Math.max(1, Math.min(curr.max_passengers, curr.passenger_count + deltaPax));
      const boardText = deltaPax > 0 ? `+${deltaPax} boarded` : `${Math.abs(deltaPax)} exited`;

      const journeyId = curr.current_journey_id || currentActive.journey_id;
      this.repo.recordHistoryStop({
        liftId: this.liftId,
        journeyId,
        fromFloor: startSnap.current_floor,
        toFloor: currentActive.floor_id,
        seqOrder: currentActive.seq_order,
        outcome: 'COMPLETED',
        passengerCount: nextPax,
      });

      // Strictly remove completed stop from active queue table
      this.repo.removeActiveQueueRow(this.liftId, currentActive.floor_id);
      const remainingRows = this.repo.getQueueRows(this.liftId);

      this.repo.updateLift(this.liftId, {
        current_floor: currentActive.floor_id,
        active_destination: null,
        operating_status: 'Passenger Boarding',
        door_status: 'Open',
        direction: 'IDLE',
        passenger_count: nextPax,
        load_kg: nextPax * 76,
        total_stops: curr.total_stops + 1,
        boarding_message: `Stop completed at Floor ${currentActive.floor_id} (${boardText})`,
        eta_seconds: this.computeTotalEta(
          currentActive.floor_id,
          null,
          remainingRows.map((r) => r.floor_id)
        ),
      });

      this.systemRepo.logActivity(
        'Smart Lift',
        `Arrived Floor ${currentActive.floor_id}`,
        `Doors open · Simulated boarding (${boardText})`,
        'success'
      );
      this.broadcastState();

      this.dwellTimer = setTimeout(() => {
        const afterDwell = this.repo.getLift(this.liftId);
        if (afterDwell.emergency_active || afterDwell.journey_status !== 'RUNNING') return;

        const nextRows = this.repo.getQueueRows(this.liftId);
        if (nextRows.length === 0) {
          this.repo.updateLift(this.liftId, {
            journey_status: 'COMPLETED',
            operating_status: 'Doors Open',
            door_status: 'Open',
            direction: 'IDLE',
            eta_seconds: 0,
            boarding_message: `Sequential FIFO journey finished at Floor ${currentActive.floor_id}`,
          });
          this.systemRepo.logActivity(
            'Smart Lift',
            'FIFO Journey Completed',
            `Completed route at Floor ${currentActive.floor_id}`,
            'success'
          );
          this.broadcastState();
          return;
        }

        // Advance FIFO strictly to index 0 (lowest seq_order)
        const nextRow = nextRows[0];
        this.repo.setQueueItemStatus(nextRow.id, 'ACTIVE');
        const cIdx = this.floorIndex(afterDwell.current_floor);
        const nIdx = this.floorIndex(nextRow.floor_id);
        const nextDir = nIdx > cIdx ? 'UP' : nIdx < cIdx ? 'DOWN' : 'IDLE';
        const remainingIds = nextRows.slice(1).map((r) => r.floor_id);

        this.repo.updateLift(this.liftId, {
          active_destination: nextRow.floor_id,
          door_status: 'Closed',
          direction: nextDir,
          operating_status: nextDir === 'UP' ? 'Moving Up' : nextDir === 'DOWN' ? 'Moving Down' : 'Standby',
          boarding_message: null,
          eta_seconds: this.computeTotalEta(afterDwell.current_floor, nextRow.floor_id, remainingIds),
        });
        this.broadcastState();
        this.scheduleActiveLeg();
      }, 950);
    };

    if (startIdx === targetIdx) {
      completeCurrentStop();
      return;
    }

    const dir = targetIdx > startIdx ? 'UP' : 'DOWN';
    const alreadyClosed = startSnap.door_status === 'Closed';
    this.closingTickPending = !alreadyClosed;

    this.repo.updateLift(this.liftId, {
      operating_status: alreadyClosed ? (dir === 'UP' ? 'Moving Up' : 'Moving Down') : 'Doors Closing',
      door_status: alreadyClosed ? 'Closed' : 'Closing',
      direction: dir,
      boarding_message: null,
    });
    this.broadcastState();

    this.legTimer = setInterval(() => {
      const curr = this.repo.getLift(this.liftId);
      const q = this.repo.getQueueRows(this.liftId);
      const active = q.find((r) => r.status === 'ACTIVE');

      if (curr.emergency_active || curr.journey_status !== 'RUNNING' || !active) {
        this.clearTimers();
        return;
      }

      if (this.closingTickPending) {
        this.closingTickPending = false;
        this.repo.updateLift(this.liftId, {
          door_status: 'Closed',
          direction: dir,
          operating_status: dir === 'UP' ? 'Moving Up' : 'Moving Down',
        });
        this.broadcastState();
        return;
      }

      const cIdx = this.floorIndex(curr.current_floor);
      const dIdx = this.floorIndex(active.floor_id);
      if (cIdx === dIdx) {
        if (this.legTimer) {
          clearInterval(this.legTimer);
          this.legTimer = null;
        }
        completeCurrentStop();
        return;
      }

      const nextIdx = dIdx > cIdx ? cIdx + 1 : cIdx - 1;
      const nextFloor = FLOOR_ASC[nextIdx].id;
      const pendingIds = q.filter((r) => r.status === 'PENDING').map((r) => r.floor_id);

      if (nextIdx === dIdx) {
        if (this.legTimer) {
          clearInterval(this.legTimer);
          this.legTimer = null;
        }
        this.repo.updateLift(this.liftId, {
          current_floor: nextFloor,
          eta_seconds: this.computeTotalEta(nextFloor, null, pendingIds),
        });
        this.broadcastState();
        completeCurrentStop();
        return;
      }

      this.repo.updateLift(this.liftId, {
        current_floor: nextFloor,
        eta_seconds: this.computeTotalEta(nextFloor, active.floor_id, pendingIds),
      });
      this.broadcastState();
    }, 520);
  }
}
