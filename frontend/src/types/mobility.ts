export type ModuleMode = 'lift' | 'parking';

export type FloorId =
  | 'B1'
  | 'G'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10';

export interface FloorMeta {
  id: FloorId;
  shortLabel: string;
  title: string;
  zone: string;
  levelIndex: number; // 0 = B1, 1 = G, 2 = 1 ... 11 = 10
}

export type LiftOperatingStatus =
  | 'Standby'
  | 'Moving Up'
  | 'Moving Down'
  | 'Doors Opening'
  | 'Doors Open'
  | 'Passenger Boarding'
  | 'Doors Closing'
  | 'Door Hold'
  | 'Paused'
  | 'Emergency Hold';

export type LiftDirection = 'UP' | 'DOWN' | 'IDLE';
export type DoorStatus = 'Open' | 'Closed' | 'Opening' | 'Closing' | 'Held Open';
export type JourneyStatus = 'IDLE' | 'RUNNING' | 'PAUSED' | 'COMPLETED';

export type EmergencyActionType =
  | 'Emergency Help'
  | 'Contact Building Security'
  | 'SOS Interface'
  | 'Accessibility Assistance';

export interface LiftState {
  liftId: string;
  currentFloor: FloorId;
  selectedDestination: FloorId | null;
  confirmedDestination: FloorId | null;
  // FIFO Sequential Multi-Floor Queue State
  queuedStops: FloorId[]; // Pending destinations in exact selection order (FIFO)
  completedStops: FloorId[]; // Completed stops in visit order
  journeySequence: FloorId[]; // Full recorded order of stops for the current journey
  journeyStatus: JourneyStatus;
  boardingMessage: string | null;

  operatingStatus: LiftOperatingStatus;
  direction: LiftDirection;
  doorStatus: DoorStatus;
  passengerCount: number;
  maxPassengers: number;
  waitingPassengers: number;
  avgWaitingTimeSec: number;
  loadKg: number;
  maxLoadKg: number;
  etaSeconds: number;
  totalStops: number;
  emergencyActive: boolean;
  emergencyType: EmergencyActionType | null;
  doorHoldActive: boolean;
}

export type PlatformStatus = 'Available' | 'Occupied' | 'Reserved' | 'Maintenance';
export type VehicleType = 'Hatchback' | 'Sedan' | 'SUV';
export type RotationDirection = 'IDLE' | 'CLOCKWISE' | 'ANTICLOCKWISE' | 'STOPPED';

export interface ParkingPlatformData {
  id: string; // P01..P12
  slotNumber: number; // 1..12
  status: PlatformStatus;
  maxWeightKg: number;
  maxHeightM: number;
  maxLengthM: number;
  vehiclePlate?: string;
  vehicleType?: VehicleType;
  vehicleWeightKg?: number;
  vehicleHeightM?: number;
  vehicleLengthM?: number;
  bookingId?: string;
  parkedAt?: string;
  ownerNote?: string;
  maintenanceReason?: string;
}

export interface VehiclePreset {
  type: VehicleType;
  label: string;
  typicalLengthM: number;
  typicalHeightM: number;
  typicalWeightKg: number;
  maxAllowedHeightM: number;
  maxAllowedWeightKg: number;
  summary: string;
}

export interface ParkingTicket {
  bookingId: string;
  vehiclePlate: string;
  vehicleType: VehicleType;
  platformId: string;
  entryTime: string;
  estimatedRetrievalSec: number;
}

export interface UsageMetricPoint {
  time: string;
  parkedCount: number;
  retrievals: number;
  occupancyPct: number;
}

export type SeverityLevel = 'info' | 'success' | 'warning' | 'emergency';

export interface AccessibilityPrefs {
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  voiceFeedback: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  severity: SeverityLevel;
}
