import { DatabaseAdapter } from './database.js';

export function initializeDatabaseSchema(db: DatabaseAdapter): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS lifts (
      id TEXT PRIMARY KEY,
      current_floor TEXT NOT NULL,
      active_destination TEXT,
      current_journey_id TEXT,
      journey_status TEXT NOT NULL,
      operating_status TEXT NOT NULL,
      direction TEXT NOT NULL,
      door_status TEXT NOT NULL,
      passenger_count INTEGER NOT NULL,
      max_passengers INTEGER NOT NULL,
      waiting_passengers INTEGER NOT NULL,
      avg_waiting_time_sec INTEGER NOT NULL,
      load_kg INTEGER NOT NULL,
      max_load_kg INTEGER NOT NULL,
      eta_seconds INTEGER NOT NULL,
      total_stops INTEGER NOT NULL,
      door_hold_active INTEGER NOT NULL DEFAULT 0,
      emergency_active INTEGER NOT NULL DEFAULT 0,
      emergency_type TEXT,
      boarding_message TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lift_queues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lift_id TEXT NOT NULL REFERENCES lifts(id) ON DELETE CASCADE,
      journey_id TEXT NOT NULL,
      floor_id TEXT NOT NULL,
      seq_order INTEGER NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lift_journey_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lift_id TEXT NOT NULL REFERENCES lifts(id) ON DELETE CASCADE,
      journey_id TEXT NOT NULL,
      from_floor TEXT NOT NULL,
      to_floor TEXT NOT NULL,
      seq_order INTEGER NOT NULL,
      outcome TEXT NOT NULL,
      passenger_count INTEGER NOT NULL,
      completed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS parking_platforms (
      id TEXT PRIMARY KEY,
      slot_number INTEGER NOT NULL UNIQUE,
      status TEXT NOT NULL,
      max_weight_kg INTEGER NOT NULL,
      max_height_m REAL NOT NULL,
      max_length_m REAL NOT NULL,
      maintenance_reason TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      registration_number TEXT NOT NULL UNIQUE,
      vehicle_type TEXT NOT NULL,
      height_m REAL NOT NULL,
      length_m REAL NOT NULL,
      weight_kg INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS parking_bookings (
      booking_id TEXT PRIMARY KEY,
      platform_id TEXT NOT NULL UNIQUE REFERENCES parking_platforms(id) ON DELETE CASCADE,
      vehicle_id INTEGER NOT NULL UNIQUE REFERENCES vehicles(id) ON DELETE CASCADE,
      booking_status TEXT NOT NULL,
      parked_at TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS parking_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id TEXT NOT NULL,
      platform_id TEXT NOT NULL REFERENCES parking_platforms(id) ON DELETE CASCADE,
      registration_number TEXT NOT NULL,
      vehicle_type TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      severity TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}
