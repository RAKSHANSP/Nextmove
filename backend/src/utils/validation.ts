import { HttpError } from './errors.js';

export const LIFT_FLOORS = [
  { id: '10', shortLabel: '10', title: 'Floor 10', zone: 'Executive Sky Lounge', levelIndex: 11 },
  { id: '9', shortLabel: '09', title: 'Floor 09', zone: 'Analytics & AI Labs', levelIndex: 10 },
  { id: '8', shortLabel: '08', title: 'Floor 08', zone: 'Smart Mobility Ops', levelIndex: 9 },
  { id: '7', shortLabel: '07', title: 'Floor 07', zone: 'Product Design Studio', levelIndex: 8 },
  { id: '6', shortLabel: '06', title: 'Floor 06', zone: 'Engineering Wing B', levelIndex: 7 },
  { id: '5', shortLabel: '05', title: 'Floor 05', zone: 'Engineering Wing A', levelIndex: 6 },
  { id: '4', shortLabel: '04', title: 'Floor 04', zone: 'Coworking Terrace', levelIndex: 5 },
  { id: '3', shortLabel: '03', title: 'Floor 03', zone: 'Conference Suites', levelIndex: 4 },
  { id: '2', shortLabel: '02', title: 'Floor 02', zone: 'Innovation Center', levelIndex: 3 },
  { id: '1', shortLabel: '01', title: 'Floor 01', zone: 'Reception & Cafeteria', levelIndex: 2 },
  { id: 'G', shortLabel: 'G', title: 'Ground Floor', zone: 'Main Lobby & Rotary Bay', levelIndex: 1 },
  { id: 'B1', shortLabel: 'B1', title: 'Basement 1', zone: 'Service & EV Vault', levelIndex: 0 },
] as const;

export type FloorId = (typeof LIFT_FLOORS)[number]['id'];
export type VehicleType = 'Hatchback' | 'Sedan' | 'SUV';

export const FLOOR_ASC = [...LIFT_FLOORS].reverse();

export const ROTARY_LIMITS = {
  maxHeightM: 1.95,
  maxLengthM: 5.05,
  maxWeightKg: 2200,
};

export function assertFloorId(raw: unknown): FloorId {
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Floor identifier must be a string (B1, G, 1–10).', 'INVALID_FLOOR');
  }
  const clean = raw.trim().toUpperCase();
  const match = LIFT_FLOORS.find((f) => f.id === clean);
  if (!match) {
    throw new HttpError(400, `Invalid floor "${raw}". Choose B1, G, or 1–10.`, 'INVALID_FLOOR');
  }
  return match.id;
}

export function sanitizePlate(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Vehicle registration number is required.', 'INVALID_PLATE');
  }
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 6 || clean.length > 12) {
    throw new HttpError(400, 'Registration number must be 6–12 alphanumeric characters (e.g. TN01AB1234).', 'INVALID_PLATE');
  }
  return clean;
}

export function assertVehicleType(raw: unknown): VehicleType {
  if (raw === 'Hatchback' || raw === 'Sedan' || raw === 'SUV') return raw;
  throw new HttpError(400, 'Vehicle type must be Hatchback, Sedan, or SUV.', 'INVALID_VEHICLE_TYPE');
}

export function assertPositiveNumber(raw: unknown, field: string, min: number, max: number): number {
  const num = typeof raw === 'number' ? raw : Number.parseFloat(String(raw));
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max}.`, 'INVALID_DIMENSION');
  }
  return num;
}

export function assertPlatformId(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Platform ID must be P01–P12.', 'INVALID_PLATFORM');
  }
  const clean = raw.trim().toUpperCase();
  if (!/^P(0[1-9]|1[0-2])$/.test(clean)) {
    throw new HttpError(400, `Platform ID "${raw}" is invalid. Valid range is P01 to P12.`, 'INVALID_PLATFORM');
  }
  return clean;
}
