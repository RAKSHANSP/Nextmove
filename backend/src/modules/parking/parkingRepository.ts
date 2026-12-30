import { DatabaseAdapter } from '../../db/database.js';
import { VehicleType } from '../../utils/validation.js';

export interface JoinedPlatformRow {
  id: string;
  slotNumber: number;
  status: 'Available' | 'Occupied' | 'Reserved' | 'Maintenance';
  maxWeightKg: number;
  maxHeightM: number;
  maxLengthM: number;
  maintenanceReason: string | null;
  vehiclePlate: string | null;
  vehicleType: VehicleType | null;
  vehicleWeightKg: number | null;
  vehicleHeightM: number | null;
  vehicleLengthM: number | null;
  bookingId: string | null;
  parkedAt: string | null;
  ownerNote: string | null;
}

export interface ParkingHistoryRow {
  id: number;
  booking_id: string;
  platform_id: string;
  registration_number: string;
  vehicle_type: string;
  action: string;
  details: string;
  created_at: string;
}

export class ParkingRepository {
  constructor(private readonly db: DatabaseAdapter) {}

  getAllPlatforms(): JoinedPlatformRow[] {
    return this.db.all<JoinedPlatformRow>(`
      SELECT
        p.id AS id,
        p.slot_number AS slotNumber,
        p.status AS status,
        p.max_weight_kg AS maxWeightKg,
        p.max_height_m AS maxHeightM,
        p.max_length_m AS maxLengthM,
        p.maintenance_reason AS maintenanceReason,
        v.registration_number AS vehiclePlate,
        v.vehicle_type AS vehicleType,
        v.weight_kg AS vehicleWeightKg,
        v.height_m AS vehicleHeightM,
        v.length_m AS vehicleLengthM,
        b.booking_id AS bookingId,
        b.parked_at AS parkedAt,
        b.notes AS ownerNote
      FROM parking_platforms p
      LEFT JOIN parking_bookings b ON b.platform_id = p.id
      LEFT JOIN vehicles v ON v.id = b.vehicle_id
      ORDER BY p.slot_number ASC
    `);
  }

  getPlatformById(id: string): JoinedPlatformRow | undefined {
    return this.db.get<JoinedPlatformRow>(
      `
      SELECT
        p.id AS id,
        p.slot_number AS slotNumber,
        p.status AS status,
        p.max_weight_kg AS maxWeightKg,
        p.max_height_m AS maxHeightM,
        p.max_length_m AS maxLengthM,
        p.maintenance_reason AS maintenanceReason,
        v.registration_number AS vehiclePlate,
        v.vehicle_type AS vehicleType,
        v.weight_kg AS vehicleWeightKg,
        v.height_m AS vehicleHeightM,
        v.length_m AS vehicleLengthM,
        b.booking_id AS bookingId,
        b.parked_at AS parkedAt,
        b.notes AS ownerNote
      FROM parking_platforms p
      LEFT JOIN parking_bookings b ON b.platform_id = p.id
      LEFT JOIN vehicles v ON v.id = b.vehicle_id
      WHERE p.id = ?
      `,
      id
    );
  }

  findActiveBookingByPlate(plate: string): { platform_id: string; booking_id: string } | undefined {
    return this.db.get<{ platform_id: string; booking_id: string }>(
      `
      SELECT b.platform_id, b.booking_id
      FROM parking_bookings b
      INNER JOIN vehicles v ON v.id = b.vehicle_id
      WHERE v.registration_number = ?
      `,
      plate
    );
  }

  findByLookupQuery(cleanQuery: string): JoinedPlatformRow | undefined {
    const compact = cleanQuery.replace(/-/g, '');
    return this.db.get<JoinedPlatformRow>(
      `
      SELECT
        p.id AS id,
        p.slot_number AS slotNumber,
        p.status AS status,
        p.max_weight_kg AS maxWeightKg,
        p.max_height_m AS maxHeightM,
        p.max_length_m AS maxLengthM,
        p.maintenance_reason AS maintenanceReason,
        v.registration_number AS vehiclePlate,
        v.vehicle_type AS vehicleType,
        v.weight_kg AS vehicleWeightKg,
        v.height_m AS vehicleHeightM,
        v.length_m AS vehicleLengthM,
        b.booking_id AS bookingId,
        b.parked_at AS parkedAt,
        b.notes AS ownerNote
      FROM parking_platforms p
      LEFT JOIN parking_bookings b ON b.platform_id = p.id
      LEFT JOIN vehicles v ON v.id = b.vehicle_id
      WHERE v.registration_number = ? OR b.booking_id = ? OR p.id = ?
      `,
      compact,
      cleanQuery,
      cleanQuery
    );
  }

  upsertVehicle(params: {
    plate: string;
    vehicleType: VehicleType;
    heightM: number;
    lengthM: number;
    weightKg: number;
  }): number {
    const now = new Date().toISOString();
    const existing = this.db.get<{ id: number }>('SELECT id FROM vehicles WHERE registration_number = ?', params.plate);
    if (existing) {
      this.db.run(
        'UPDATE vehicles SET vehicle_type = ?, height_m = ?, length_m = ?, weight_kg = ?, updated_at = ? WHERE id = ?',
        params.vehicleType,
        params.heightM,
        params.lengthM,
        params.weightKg,
        now,
        existing.id
      );
      return existing.id;
    }
    const res = this.db.run(
      'INSERT INTO vehicles (registration_number, vehicle_type, height_m, length_m, weight_kg, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      params.plate,
      params.vehicleType,
      params.heightM,
      params.lengthM,
      params.weightKg,
      now,
      now
    );
    return Number(res.lastInsertRowid);
  }

  assignPlatformAndPark(params: {
    platformId: string;
    vehicleId: number;
    plate: string;
    vehicleType: VehicleType;
    bookingId: string;
    parkedAt: string;
    notes: string;
  }): void {
    const now = new Date().toISOString();
    this.db.transaction(() => {
      const plat = this.db.get<{ status: string }>('SELECT status FROM parking_platforms WHERE id = ?', params.platformId);
      if (!plat || plat.status !== 'Available') {
        throw new Error(`Platform ${params.platformId} is no longer Available.`);
      }
      this.db.run(
        'UPDATE parking_platforms SET status = ?, maintenance_reason = NULL, updated_at = ? WHERE id = ?',
        'Occupied',
        now,
        params.platformId
      );
      this.db.run(
        'INSERT INTO parking_bookings (booking_id, platform_id, vehicle_id, booking_status, parked_at, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        params.bookingId,
        params.platformId,
        params.vehicleId,
        'ACTIVE',
        params.parkedAt,
        params.notes,
        now
      );
      this.db.run(
        'INSERT INTO parking_history (booking_id, platform_id, registration_number, vehicle_type, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        params.bookingId,
        params.platformId,
        params.plate,
        params.vehicleType,
        'PARKED',
        params.notes,
        now
      );
    });
  }

  releaseBooking(params: { platformId: string; bookingId: string; plate: string; vehicleType: string }): void {
    const now = new Date().toISOString();
    this.db.transaction(() => {
      this.db.run('DELETE FROM parking_bookings WHERE platform_id = ?', params.platformId);
      this.db.run(
        'UPDATE parking_platforms SET status = ?, maintenance_reason = NULL, updated_at = ? WHERE id = ?',
        'Available',
        now,
        params.platformId
      );
      this.db.run(
        'INSERT INTO parking_history (booking_id, platform_id, registration_number, vehicle_type, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        params.bookingId,
        params.platformId,
        params.plate,
        params.vehicleType,
        'RETRIEVED',
        `Driver collected ${params.plate}; Bay ${params.platformId} freed to Available.`,
        now
      );
    });
  }

  setPlatformMaintenance(platformId: string, status: 'Available' | 'Maintenance', reason: string | null): void {
    const now = new Date().toISOString();
    this.db.run(
      'UPDATE parking_platforms SET status = ?, maintenance_reason = ?, updated_at = ? WHERE id = ?',
      status,
      reason,
      now,
      platformId
    );
  }

  getHistory(limit = 50): ParkingHistoryRow[] {
    return this.db.all<ParkingHistoryRow>('SELECT * FROM parking_history ORDER BY id DESC LIMIT ?', limit);
  }
}
