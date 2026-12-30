
import {
  FloorId,
  FloorMeta,
  ParkingPlatformData,
  ParkingTicket,
  RotationDirection,
  VehicleType,
} from '../types/mobility';

// ==========================================
// API BASE URL CONFIGURATION
// ==========================================

function resolveApiBaseUrl(): string {
  const envUrl = (
    import.meta.env.VITE_API_URL as string | undefined
  )?.trim().replace(/\/+$/, '');

  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;

    const isLocal =
      hostname === 'localhost' ||
      hostname === '127.0.0.1';

    // Production: Render or other hosted environment
    if (!isLocal) {
      if (
        envUrl &&
        !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(envUrl)
      ) {
        return envUrl.endsWith('/api')
          ? envUrl
          : `${envUrl}/api`;
      }

      // Same-origin backend
      return `${window.location.origin}/api`;
    }
  }

  // Local development
  return envUrl || 'http://localhost:5000/api';
}

export const API_BASE_URL = resolveApiBaseUrl();

// ==========================================
// API ERROR HANDLING
// ==========================================

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR'
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

interface Envelope<T> {
  ok: boolean;
  data: T;
  error?: string;
  code?: string;
}

// ==========================================
// COMMON REQUEST FUNCTION
// ==========================================

async function request<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      0,
      'Unable to reach NEXMOVE backend server.',
      'NETWORK_ERROR'
    );
  }

  let parsed: Envelope<T> | null = null;

  try {
    parsed = await response.json() as Envelope<T>;
  } catch {
    // Handle empty or non-JSON responses
  }

  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      parsed?.error ||
        `Request failed with HTTP ${response.status}`,
      parsed?.code || 'HTTP_ERROR'
    );
  }

  if (parsed && 'data' in parsed) {
    return parsed.data;
  }

  return parsed as unknown as T;
}

// ==========================================
// LIFT INTERFACES
// ==========================================

export interface BackendLiftSnapshot {
  liftId: string;
  currentFloor: FloorId;
  selectedDestination: FloorId | null;
  confirmedDestination: FloorId | null;
  queuedStops: FloorId[];
  completedStops: FloorId[];
  journeySequence: FloorId[];

  journeyStatus:
    | 'IDLE'
    | 'RUNNING'
    | 'PAUSED'
    | 'COMPLETED';

  boardingMessage: string | null;
  operatingStatus: string;
  direction: 'UP' | 'DOWN' | 'IDLE';

  doorStatus:
    | 'Open'
    | 'Closed'
    | 'Opening'
    | 'Closing'
    | 'Held Open';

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
}

// ==========================================
// PARKING INTERFACES
// ==========================================

export interface BackendRetrievalState {
  active: boolean;
  readyForCollection: boolean;
  platformId: string | null;
  vehiclePlate: string | null;
  bookingId: string | null;
  progressPct: number;
  stageLabel: string;
}

export interface BackendParkingSnapshot {
  totalPlatforms: number;
  occupiedCount: number;
  availableCount: number;
  reservedCount: number;
  maintenanceCount: number;
  carouselAngleDeg: number;
  rotationDirection: RotationDirection;
  groundBayPlatformId: string;
  retrievalState: BackendRetrievalState;
  latestTicket: ParkingTicket | null;
  platforms: ParkingPlatformData[];
}

export interface VehicleCompatibilityResult {
  vehicleId: number;
  registrationNumber: string;
  vehicleType: VehicleType;
  heightM: number;
  lengthM: number;
  weightKg: number;
  compatiblePlatforms: ParkingPlatformData[];
}

// ==========================================
// ACTIVITY INTERFACE
// ==========================================

export interface ActivityEntry {
  id: number;
  module: string;
  action: string;
  detail: string;
  severity: string;
  created_at: string;
}

// ==========================================
// LIFT API
// ==========================================

export const liftApi = {
  getStatus: () =>
    request<BackendLiftSnapshot>('/lift/status'),

  getFloors: () =>
    request<FloorMeta[]>('/lift/floors'),

  getQueue: () =>
    request<{
      activeDestination: FloorId | null;
      upcomingQueue: FloorId[];
      completedStops: FloorId[];
      journeySequence: FloorId[];
    }>('/lift/queue'),

  addFloor: (floor: FloorId) =>
    request<BackendLiftSnapshot>('/lift/queue', {
      method: 'POST',
      body: JSON.stringify({ floor }),
    }),

  removeFloor: (floorOrId: string) =>
    request<BackendLiftSnapshot>(
      `/lift/queue/${encodeURIComponent(floorOrId)}`,
      { method: 'DELETE' }
    ),

  clearQueue: () =>
    request<BackendLiftSnapshot>('/lift/queue', {
      method: 'DELETE',
    }),

  openDoors: () =>
    request<BackendLiftSnapshot>('/lift/doors/open', {
      method: 'POST',
      body: '{}',
    }),

  closeDoors: () =>
    request<BackendLiftSnapshot>('/lift/doors/close', {
      method: 'POST',
      body: '{}',
    }),

  toggleHold: () =>
    request<BackendLiftSnapshot>('/lift/hold', {
      method: 'POST',
      body: '{}',
    }),

  stepDirection: (direction: 'UP' | 'DOWN') =>
    request<BackendLiftSnapshot>('/lift/step', {
      method: 'POST',
      body: JSON.stringify({ direction }),
    }),

  pause: () =>
    request<BackendLiftSnapshot>('/lift/pause', {
      method: 'POST',
      body: '{}',
    }),

  resume: () =>
    request<BackendLiftSnapshot>('/lift/resume', {
      method: 'POST',
      body: '{}',
    }),

  cancel: () =>
    request<BackendLiftSnapshot>('/lift/cancel', {
      method: 'POST',
      body: '{}',
    }),

  adjustPassengers: (delta: number) =>
    request<BackendLiftSnapshot>('/lift/passengers', {
      method: 'POST',
      body: JSON.stringify({ delta }),
    }),

  triggerEmergency: (action: string) =>
    request<BackendLiftSnapshot>('/lift/emergency', {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),

  resolveEmergency: () =>
    request<BackendLiftSnapshot>('/lift/emergency', {
      method: 'DELETE',
    }),

  getHistory: () =>
    request<unknown[]>('/lift/history'),
};

// ==========================================
// ROTARY PARKING API
// ==========================================

export const parkingApi = {
  getStatus: () =>
    request<BackendParkingSnapshot>('/parking/status'),

  getPlatforms: (status?: string) =>
    request<ParkingPlatformData[]>(
      `/parking/platforms${
        status ? `?status=${encodeURIComponent(status)}` : ''
      }`
    ),

  getPlatformById: (id: string) =>
    request<ParkingPlatformData>(
      `/parking/platforms/${encodeURIComponent(id)}`
    ),

  registerVehicle: (payload: {
    registrationNumber: string;
    vehicleType: VehicleType;
    heightM: number;
    lengthM: number;
    weightKg: number;
  }) =>
    request<VehicleCompatibilityResult>('/parking/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  parkVehicle: (payload: {
    registrationNumber: string;
    vehicleType: VehicleType;
    heightM: number;
    lengthM: number;
    weightKg: number;
    platformId: string;
  }) =>
    request<{
      ticket: ParkingTicket;
      state: BackendParkingSnapshot;
    }>('/parking/park', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  retrieveVehicle: (query: string) =>
    request<BackendParkingSnapshot>('/parking/retrieve', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  completeCollection: () =>
    request<BackendParkingSnapshot>(
      '/parking/retrieve/complete',
      {
        method: 'POST',
        body: '{}',
      }
    ),

  rotate: (
    direction:
      | 'CLOCKWISE'
      | 'ANTICLOCKWISE'
      | 'STOP'
      | 'INDEX',
    platformId?: string
  ) =>
    request<BackendParkingSnapshot>('/parking/rotate', {
      method: 'POST',
      body: JSON.stringify({ direction, platformId }),
    }),

  updatePlatformStatus: (
    id: string,
    status: 'Available' | 'Maintenance'
  ) =>
    request<BackendParkingSnapshot>(
      `/parking/platforms/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    ),

  clearTicket: () =>
    request<BackendParkingSnapshot>('/parking/ticket', {
      method: 'DELETE',
    }),

  getHistory: () =>
    request<unknown[]>('/parking/history'),
};

// ==========================================
// SYSTEM API
// ==========================================

export const systemApi = {
  getHealth: () =>
    request<{ ok?: boolean }>('/health'),

  getStats: () =>
    request<unknown>('/dashboard/stats'),

  getActivity: (limit = 25) =>
    request<ActivityEntry[]>(
      `/dashboard/activity?limit=${limit}`
    ),

  resetDatabase: () =>
    request<{
      lift: BackendLiftSnapshot;
      parking: BackendParkingSnapshot;
    }>('/system/reset', {
      method: 'POST',
      body: '{}',
    }),

  // ========================================
  // REAL-TIME SERVER SENT EVENTS
  // ========================================

  subscribeEvents: (handlers: {
    onSnapshot?: (payload: {
      lift: BackendLiftSnapshot;
      parking: BackendParkingSnapshot;
    }) => void;

    onLift?: (lift: BackendLiftSnapshot) => void;

    onParking?: (parking: BackendParkingSnapshot) => void;

    onError?: () => void;

    onOpen?: () => void;
  }) => {
    const es = new EventSource(
      `${API_BASE_URL}/events`
    );

    es.addEventListener('open', () => {
      handlers.onOpen?.();
    });

    es.addEventListener('snapshot', (event) => {
      try {
        handlers.onSnapshot?.(
          JSON.parse((event as MessageEvent).data)
        );
      } catch (error) {
        console.error('Invalid snapshot event:', error);
      }
    });

    es.addEventListener('lift', (event) => {
      try {
        handlers.onLift?.(
          JSON.parse((event as MessageEvent).data)
        );
      } catch (error) {
        console.error('Invalid lift event:', error);
      }
    });

    es.addEventListener('parking', (event) => {
      try {
        handlers.onParking?.(
          JSON.parse((event as MessageEvent).data)
        );
      } catch (error) {
        console.error('Invalid parking event:', error);
      }
    });

    es.addEventListener('error', () => {
      handlers.onError?.();
    });

    return es;
  },
};
