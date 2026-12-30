import { DatabaseAdapter } from './database.js';

export function seedInitialData(db: DatabaseAdapter): void {
  const now = new Date().toISOString();

  const existingLift = db.get<{ id: string }>('SELECT id FROM lifts WHERE id = ?', 'LIFT-01');
  if (!existingLift) {
    db.run(
      `INSERT INTO lifts (
        id, current_floor, active_destination, current_journey_id, journey_status,
        operating_status, direction, door_status, passenger_count, max_passengers,
        waiting_passengers, avg_waiting_time_sec, load_kg, max_load_kg,
        eta_seconds, total_stops, door_hold_active, emergency_active,
        emergency_type, boarding_message, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'LIFT-01',
      'G',
      null,
      null,
      'IDLE',
      'Standby',
      'IDLE',
      'Closed',
      4,
      16,
      3,
      14,
      304,
      1200,
      0,
      14,
      0,
      0,
      null,
      null,
      now
    );

    db.run(
      `INSERT INTO lift_journey_history (
        lift_id, journey_id, from_floor, to_floor, seq_order, outcome, passenger_count, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      'LIFT-01',
      'JRN-INIT',
      '8',
      'G',
      1,
      'COMPLETED',
      4,
      now
    );
  }

  const platformCount = db.get<{ cnt: number }>('SELECT COUNT(*) as cnt FROM parking_platforms');
  if (!platformCount || platformCount.cnt === 0) {
    const initialPlatforms = [
      { id: 'P01', slot: 1, status: 'Available', maint: null },
      { id: 'P02', slot: 2, status: 'Occupied', maint: null },
      { id: 'P03', slot: 3, status: 'Available', maint: null },
      { id: 'P04', slot: 4, status: 'Occupied', maint: null },
      { id: 'P05', slot: 5, status: 'Reserved', maint: null },
      { id: 'P06', slot: 6, status: 'Occupied', maint: null },
      { id: 'P07', slot: 7, status: 'Occupied', maint: null },
      { id: 'P08', slot: 8, status: 'Maintenance', maint: 'Drive Chain Tension Sensor Calibration' },
      { id: 'P09', slot: 9, status: 'Occupied', maint: null },
      { id: 'P10', slot: 10, status: 'Reserved', maint: null },
      { id: 'P11', slot: 11, status: 'Available', maint: null },
      { id: 'P12', slot: 12, status: 'Available', maint: null },
    ];

    const seededCars = [
      { plate: 'TN01AB1234', type: 'Sedan', h: 1.48, l: 4.58, w: 1520, pid: 'P02', bid: 'NXM-1042', bstat: 'ACTIVE', parkedAt: '09:15 AM', note: 'Sedan · Balanced Carrier Load' },
      { plate: 'TN02CD5678', type: 'SUV', h: 1.79, l: 4.78, w: 2040, pid: 'P04', bid: 'NXM-1089', bstat: 'ACTIVE', parkedAt: '10:05 AM', note: 'SUV · Heavy Cradle Checked' },
      { plate: 'TN07GH8901', type: 'Sedan', h: 1.46, l: 4.52, w: 1490, pid: 'P05', bid: 'NXM-RSV1', bstat: 'RESERVED', parkedAt: 'Reserved · 03:00 PM', note: 'Priority Fleet Reservation' },
      { plate: 'TN09EF4567', type: 'Hatchback', h: 1.54, l: 3.95, w: 1180, pid: 'P06', bid: 'NXM-1124', bstat: 'ACTIVE', parkedAt: '11:20 AM', note: 'Hatchback · Compact Footprint' },
      { plate: 'TN12RS7890', type: 'Hatchback', h: 1.55, l: 4.02, w: 1210, pid: 'P07', bid: 'NXM-1151', bstat: 'ACTIVE', parkedAt: '11:50 AM', note: 'Hatchback · Entry Verified' },
      { plate: 'TN10JK2468', type: 'SUV', h: 1.76, l: 4.72, w: 1980, pid: 'P09', bid: 'NXM-1198', bstat: 'ACTIVE', parkedAt: '12:40 PM', note: 'SUV · Sensor Alignment OK' },
      { plate: 'TN04LM1357', type: 'Hatchback', h: 1.51, l: 3.92, w: 1140, pid: 'P10', bid: 'NXM-RSV2', bstat: 'RESERVED', parkedAt: 'Reserved · 04:15 PM', note: 'Pre-booked Visitor Bay' },
    ];

    db.transaction(() => {
      for (const p of initialPlatforms) {
        db.run(
          `INSERT INTO parking_platforms (
            id, slot_number, status, max_weight_kg, max_height_m, max_length_m, maintenance_reason, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          p.id,
          p.slot,
          p.status,
          2200,
          1.95,
          5.05,
          p.maint,
          now
        );
      }

      for (const car of seededCars) {
        const res = db.run(
          `INSERT INTO vehicles (
            registration_number, vehicle_type, height_m, length_m, weight_kg, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          car.plate,
          car.type,
          car.h,
          car.l,
          car.w,
          now,
          now
        );

        db.run(
          `INSERT INTO parking_bookings (
            booking_id, platform_id, vehicle_id, booking_status, parked_at, notes, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          car.bid,
          car.pid,
          Number(res.lastInsertRowid),
          car.bstat,
          car.parkedAt,
          car.note,
          now
        );

        db.run(
          `INSERT INTO parking_history (
            booking_id, platform_id, registration_number, vehicle_type, action, details, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          car.bid,
          car.pid,
          car.plate,
          car.type,
          car.bstat === 'RESERVED' ? 'RESERVED' : 'PARKED',
          car.note,
          now
        );
      }

      db.run(
        `INSERT INTO system_activity (module, action, detail, severity, created_at) VALUES (?, ?, ?, ?, ?)`,
        'System',
        'SQLite Database Initialized',
        'Seeded LIFT-01 and 12 Rotary Stack platforms (P01–P12)',
        'success',
        now
      );
    });
  }
}
