import { FloorMeta, VehiclePreset, VehicleType } from '../types/mobility';

export const LIFT_FLOORS: FloorMeta[] = [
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
];

export const FLOOR_ORDER_ASC: FloorMeta[] = [...LIFT_FLOORS].reverse();

export const VEHICLE_PRESETS: Record<VehicleType, VehiclePreset> = {
  Hatchback: {
    type: 'Hatchback',
    label: 'Compact Hatchback',
    typicalLengthM: 3.95,
    typicalHeightM: 1.54,
    typicalWeightKg: 1180,
    maxAllowedHeightM: 1.95,
    maxAllowedWeightKg: 2200,
    summary: 'Compact city footprint · Compatible with all P01–P12 cradles',
  },
  Sedan: {
    type: 'Sedan',
    label: 'Executive Sedan',
    typicalLengthM: 4.58,
    typicalHeightM: 1.48,
    typicalWeightKg: 1520,
    maxAllowedHeightM: 1.95,
    maxAllowedWeightKg: 2200,
    summary: 'Mid-size wheelbase · Balanced carrier load distribution',
  },
  SUV: {
    type: 'SUV',
    label: 'Utility SUV / Crossover',
    typicalLengthM: 4.78,
    typicalHeightM: 1.79,
    typicalWeightKg: 2040,
    maxAllowedHeightM: 1.95,
    maxAllowedWeightKg: 2200,
    summary: 'Tall profile · Requires <= 1.95 m height & <= 2,200 kg payload',
  },
};

export const SAMPLE_PLATES_QUICK_FILL = [
  'TN11XY4455',
  'TN22MN9087',
  'KA05PQ3312',
];

export const ROTARY_SPEC_LIMITS = {
  maxHeightM: 1.95,
  maxLengthM: 5.05,
  maxWeightKg: 2200,
  stepDegrees: 30, // 360 / 12 platforms
  secPerStep: 5,
};
