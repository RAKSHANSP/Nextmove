import { DatabaseAdapter } from '../../db/database.js';
import { FloorId } from '../../utils/validation.js';

export interface LiftRow {
  id: string;
  current_floor: FloorId;
  active_destination: FloorId | null;
  current_journey_id: string | null;
  journey_status: 'IDLE' | 'RUNNING' | 'PAUSED' | 'COMPLETED';
  operating_status: string;
  direction: 'UP' | 'DOWN' | 'IDLE';
  door_status: 'Open' | 'Closed' | 'Opening' | 'Closing' | 'Held Open';
  passenger_count: number;
  max_passengers: number;
  waiting_passengers: number;
  avg_waiting_time_sec: number;
  load_kg: number;
  max_load_kg: number;
  eta_seconds: number;
  total_stops: number;
  door_hold_active: number;
  emergency_active: number;
  emergency_type: string | null;
  boarding_message: string | null;
  updated_at: string;
}

export interface LiftQueueRow {
  id: number;
  lift_id: string;
  journey_id: string;
  floor_id: FloorId;
  seq_order: number;
  status: 'PENDING' | 'ACTIVE';
  created_at: string;
  updated_at: string;
}

export interface LiftHistoryRow {
  id: number;
  lift_id: string;
  journey_id: string;
  from_floor: string;
  to_floor: string;
  seq_order: number;
  outcome: string;
  passenger_count: number;
  completed_at: string;
}

export class LiftRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  getLift(liftId = 'LIFT-01'): LiftRow {
    const row = this.db.get<LiftRow>('SELECT * FROM lifts WHERE id = ?', liftId);
    if (!row) throw new Error(`Lift ${liftId} missing in database`);
    return row;
  }

  updateLift(liftId: string, patch: Partial<Omit<LiftRow, 'id'>>): LiftRow {
    const entries = Object.entries(patch).filter(([, v]) => v !== undefined);
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    const vals = entries.map(([, v]) => v as string | number | null);
    this.db.run(
      `UPDATE lifts SET ${sets}, updated_at = ? WHERE id = ?`,
      ...vals,
      new Date().toISOString(),
      liftId
    );
    return this.getLift(liftId);
  }

  /**
   * STRICT FIFO QUERY: Always ordered strictly by insertion seq_order ASC — never by floor number.
   */
  getQueueRows(liftId = 'LIFT-01'): LiftQueueRow[] {
    return this.db.all<LiftQueueRow>(
      'SELECT * FROM lift_queues WHERE lift_id = ? ORDER BY seq_order ASC, id ASC',
      liftId
    );
  }

  getNextSeqOrder(liftId = 'LIFT-01', journeyId: string): number {
    const maxQ = this.db.get<{ m: number | null }>(
      'SELECT MAX(seq_order) as m FROM lift_queues WHERE lift_id = ?',
      liftId
    )?.m ?? 0;
    const maxH = this.db.get<{ m: number | null }>(
      'SELECT MAX(seq_order) as m FROM lift_journey_history WHERE lift_id = ? AND journey_id = ?',
      liftId,
      journeyId
    )?.m ?? 0;
    return Math.max(maxQ, maxH) + 1;
  }

  enqueueFloor(
    liftId: string,
    journeyId: string,
    floorId: FloorId,
    seqOrder: number,
    status: 'PENDING' | 'ACTIVE'
  ): LiftQueueRow {
    const now = new Date().toISOString();
    const res = this.db.run(
      'INSERT INTO lift_queues (lift_id, journey_id, floor_id, seq_order, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      liftId,
      journeyId,
      floorId,
      seqOrder,
      status,
      now,
      now
    );
    return this.db.get<LiftQueueRow>('SELECT * FROM lift_queues WHERE id = ?', Number(res.lastInsertRowid))!;
  }

  setQueueItemStatus(id: number, status: 'PENDING' | 'ACTIVE'): void {
    this.db.run('UPDATE lift_queues SET status = ?, updated_at = ? WHERE id = ?', status, new Date().toISOString(), id);
  }

  deleteQueueItemByIdOrFloor(liftId: string, idOrFloor: string): number {
    const asNum = Number(idOrFloor);
    if (Number.isInteger(asNum) && String(asNum) === idOrFloor) {
      // If floor string '1'..'10' matches floor_id first, prefer exact queue floor_id match unless status='PENDING' row id requested
      const byFloor = this.db.run(
        "DELETE FROM lift_queues WHERE lift_id = ? AND floor_id = ? AND status = 'PENDING'",
        liftId,
        idOrFloor
      );
      if (Number(byFloor.changes) > 0) return Number(byFloor.changes);
      const byRowId = this.db.run(
        "DELETE FROM lift_queues WHERE lift_id = ? AND id = ? AND status = 'PENDING'",
        liftId,
        asNum
      );
      return Number(byRowId.changes);
    }
    const clean = idOrFloor.trim().toUpperCase();
    const res = this.db.run(
      "DELETE FROM lift_queues WHERE lift_id = ? AND floor_id = ? AND status = 'PENDING'",
      liftId,
      clean
    );
    return Number(res.changes);
  }

  removeActiveQueueRow(liftId: string, floorId: FloorId): void {
    this.db.run("DELETE FROM lift_queues WHERE lift_id = ? AND floor_id = ? AND status = 'ACTIVE'", liftId, floorId);
  }

  clearPendingQueue(liftId = 'LIFT-01'): number {
    const res = this.db.run("DELETE FROM lift_queues WHERE lift_id = ? AND status = 'PENDING'", liftId);
    return Number(res.changes);
  }

  clearAllQueue(liftId = 'LIFT-01'): number {
    const res = this.db.run('DELETE FROM lift_queues WHERE lift_id = ?', liftId);
    return Number(res.changes);
  }

  recordHistoryStop(params: {
    liftId: string;
    journeyId: string;
    fromFloor: FloorId;
    toFloor: FloorId;
    seqOrder: number;
    outcome: 'COMPLETED' | 'CANCELLED';
    passengerCount: number;
  }): void {
    this.db.run(
      `INSERT INTO lift_journey_history (
        lift_id, journey_id, from_floor, to_floor, seq_order, outcome, passenger_count, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      params.liftId,
      params.journeyId,
      params.fromFloor,
      params.toFloor,
      params.seqOrder,
      params.outcome,
      params.passengerCount,
      new Date().toISOString()
    );
  }

  getJourneyStops(liftId: string, journeyId: string | null): LiftHistoryRow[] {
    if (!journeyId) return [];
    return this.db.all<LiftHistoryRow>(
      "SELECT * FROM lift_journey_history WHERE lift_id = ? AND journey_id = ? AND outcome = 'COMPLETED' ORDER BY seq_order ASC, id ASC",
      liftId,
      journeyId
    );
  }

  getHistory(liftId = 'LIFT-01', limit = 40): LiftHistoryRow[] {
    return this.db.all<LiftHistoryRow>(
      'SELECT * FROM lift_journey_history WHERE lift_id = ? ORDER BY id DESC LIMIT ?',
      liftId,
      limit
    );
  }
}
