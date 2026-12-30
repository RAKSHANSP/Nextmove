import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LIFT_FLOORS as FALLBACK_FLOORS } from '../data/sampleVehicles';
import { INITIAL_PARKING_PLATFORMS } from '../data/parkingPlatforms';
import {
  API_BASE_URL,
  ApiClientError,
  BackendLiftSnapshot,
  BackendParkingSnapshot,
  liftApi,
  parkingApi,
  systemApi,
} from '../services/api';
import {
  AccessibilityPrefs,
  EmergencyActionType,
  FloorId,
  FloorMeta,
  LiftOperatingStatus,
  LiftState,
  ModuleMode,
  ParkingPlatformData,
  ParkingTicket,
  RotationDirection,
  SeverityLevel,
  ToastItem,
  VehicleType,
} from '../types/mobility';

const DEFAULT_PREFS: AccessibilityPrefs = {
  highContrast: false,
  largeText: false,
  reducedMotion: false,
  voiceFeedback: true,
};

const INITIAL_LIFT_STATE: LiftState = {
  liftId: 'LIFT-01',
  currentFloor: 'G',
  selectedDestination: null,
  confirmedDestination: null,
  queuedStops: [],
  completedStops: [],
  journeySequence: [],
  journeyStatus: 'IDLE',
  boardingMessage: null,
  operatingStatus: 'Standby',
  direction: 'IDLE',
  doorStatus: 'Closed',
  passengerCount: 4,
  maxPassengers: 16,
  waitingPassengers: 3,
  avgWaitingTimeSec: 14,
  loadKg: 304,
  maxLoadKg: 1200,
  etaSeconds: 0,
  totalStops: 14,
  emergencyActive: false,
  emergencyType: null,
  doorHoldActive: false,
};

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export type ApiConnectionStatus = 'loading' | 'connected' | 'disconnected';

export interface RetrievalProcessState {
  active: boolean;
  readyForCollection: boolean;
  platformId: string | null;
  vehiclePlate: string | null;
  bookingId: string | null;
  progressPct: number;
  stageLabel: string;
}

function mapBackendLift(b: BackendLiftSnapshot): LiftState {
  return {
    liftId: b.liftId,
    currentFloor: b.currentFloor,
    selectedDestination: b.selectedDestination,
    confirmedDestination: b.confirmedDestination,
    queuedStops: b.queuedStops,
    completedStops: b.completedStops,
    journeySequence: b.journeySequence,
    journeyStatus: b.journeyStatus,
    boardingMessage: b.boardingMessage,
    operatingStatus: b.operatingStatus as LiftOperatingStatus,
    direction: b.direction,
    doorStatus: b.doorStatus,
    passengerCount: b.passengerCount,
    maxPassengers: b.maxPassengers,
    waitingPassengers: b.waitingPassengers,
    avgWaitingTimeSec: b.avgWaitingTimeSec,
    loadKg: b.loadKg,
    maxLoadKg: b.maxLoadKg,
    etaSeconds: b.etaSeconds,
    totalStops: b.totalStops,
    emergencyActive: b.emergencyActive,
    emergencyType: (b.emergencyType as EmergencyActionType | null) ?? null,
    doorHoldActive: b.doorHoldActive,
  };
}

interface MobilityContextValue {
  activeModule: ModuleMode;
  setActiveModule: (m: ModuleMode) => void;
  currentTime: Date;

  apiStatus: ApiConnectionStatus;
  apiError: string | null;
  isBusy: boolean;
  reconnectBackend: () => Promise<void>;
  availableFloors: FloorMeta[];

  prefs: AccessibilityPrefs;
  togglePref: (key: keyof AccessibilityPrefs) => void;
  lastVoiceCaption: string;
  announceVoice: (text: string, urgent?: boolean) => void;
  processVoiceCommand: (phrase: string) => void;

  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, description: string, severity?: SeverityLevel) => void;
  operationalFeedback: string;

  // Smart Lift Operations & Backend FIFO Queue API
  lift: LiftState;
  nextFloorLabel: string;
  estimatedJourneySeconds: number;
  selectLiftFloor: (floor: FloorId) => void;
  addFloorToQueue: (floor: FloorId) => void;
  removeFloorFromQueue: (floor: FloorId) => void;
  clearFloorQueue: () => void;
  pauseQueueJourney: () => void;
  resumeQueueJourney: () => void;
  cancelQueueJourney: () => void;
  callLift: () => void;
  stepLiftDirection: (dir: 'UP' | 'DOWN') => void;
  openLiftDoors: () => void;
  closeLiftDoors: () => void;
  toggleHoldDoors: () => void;
  adjustPassengers: (delta: number) => void;
  triggerEmergencySimulation: (action: EmergencyActionType) => void;
  resolveEmergencySimulation: () => void;

  // Smart Rotary Stack Parking Backend API
  platforms: ParkingPlatformData[];
  selectedPlatformId: string;
  setSelectedPlatformId: (id: string) => void;
  groundBayPlatformId: string;
  carouselAngleDeg: number;
  rotationDirection: RotationDirection;
  retrievalState: RetrievalProcessState;
  latestTicket: ParkingTicket | null;
  clearLatestTicket: () => void;
  rotateClockwise: () => void;
  rotateAnticlockwise: () => void;
  stopRotation: () => void;
  rotateToPlatform: (platformId: string) => void;
  parkVehicle: (payload: {
    plate: string;
    vehicleType: VehicleType;
    heightM: number;
    lengthM: number;
    weightKg: number;
    platformId: string;
  }) => Promise<{ ok: boolean; error?: string; ticket?: ParkingTicket }>;
  startVehicleRetrieval: (query: string) => Promise<{ ok: boolean; error?: string }>;
  completeVehicleCollection: () => void;
  updatePlatformStatusNote: (platformId: string, status: 'Available' | 'Maintenance') => void;
  resetAllDemoData: () => void;
}

const MobilityContext = createContext<MobilityContextValue | null>(null);

export const MobilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeModule, setActiveModule] = useState<ModuleMode>('lift');
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  const [apiStatus, setApiStatus] = useState<ApiConnectionStatus>('loading');
  const [apiError, setApiError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [availableFloors, setAvailableFloors] = useState<FloorMeta[]>(FALLBACK_FLOORS);

  const [prefs, setPrefs] = useState<AccessibilityPrefs>(DEFAULT_PREFS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [lastVoiceCaption, setLastVoiceCaption] = useState<string>(
    'Connecting to NEXMOVE backend API...'
  );
  const [operationalFeedback, setOperationalFeedback] = useState<string>(
    'Connecting to NEXMOVE SQLite backend...'
  );

  const [lift, setLift] = useState<LiftState>(INITIAL_LIFT_STATE);
  const prevLiftRef = useRef<LiftState>(INITIAL_LIFT_STATE);

  const [platforms, setPlatforms] = useState<ParkingPlatformData[]>(INITIAL_PARKING_PLATFORMS);
  const [carouselAngleDeg, setCarouselAngleDeg] = useState<number>(0);
  const [rotationDirection, setRotationDirection] = useState<RotationDirection>('IDLE');
  const [groundBayPlatformId, setGroundBayPlatformId] = useState<string>('P01');
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>('P02');
  const [latestTicket, setLatestTicket] = useState<ParkingTicket | null>(null);
  const [retrievalState, setRetrievalState] = useState<RetrievalProcessState>({
    active: false,
    readyForCollection: false,
    platformId: null,
    vehiclePlate: null,
    bookingId: null,
    progressPct: 0,
    stageLabel: 'Standby at Ground Retrieval Bay',
  });
  const prevReadyRef = useRef<boolean>(false);

  const sseRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setCurrentTime(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-contrast', prefs.highContrast ? 'high' : 'standard');
    document.documentElement.setAttribute('data-large-text', String(prefs.largeText));
    document.documentElement.setAttribute('data-reduced-motion', String(prefs.reducedMotion));
  }, [prefs]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((title: string, description = '', severity: SeverityLevel = 'info') => {
    const id = uid('TST');
    setToasts([{ id, title, description, severity }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const announceVoice = useCallback(
    (text: string, urgent = false) => {
      setLastVoiceCaption(text);
      setOperationalFeedback(text);
      if (!prefs.voiceFeedback) return;
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utt = new SpeechSynthesisUtterance(text);
          utt.rate = urgent ? 1.04 : 0.98;
          window.speechSynthesis.speak(utt);
        }
      } catch {
        // safe fallback
      }
    },
    [prefs.voiceFeedback]
  );

  const applyLiftSnapshot = useCallback(
    (raw: BackendLiftSnapshot) => {
      const next = mapBackendLift(raw);
      const prev = prevLiftRef.current;

      if (next.boardingMessage && next.boardingMessage !== prev.boardingMessage) {
        announceVoice(`Arrived at Floor ${next.currentFloor}. ${next.boardingMessage}`);
        if (next.journeyStatus === 'COMPLETED') {
          pushToast('Journey Completed', `Completed FIFO route at Floor ${next.currentFloor}.`, 'success');
        }
      }
      prevLiftRef.current = next;
      setLift(next);
    },
    [announceVoice, pushToast]
  );

  const applyParkingSnapshot = useCallback(
    (p: BackendParkingSnapshot) => {
      setPlatforms(p.platforms);
      setCarouselAngleDeg(p.carouselAngleDeg);
      setRotationDirection(p.rotationDirection);
      setGroundBayPlatformId(p.groundBayPlatformId);
      setRetrievalState(p.retrievalState);
      setLatestTicket(p.latestTicket);

      if (p.retrievalState.readyForCollection && !prevReadyRef.current) {
        announceVoice(`Vehicle ${p.retrievalState.vehiclePlate} ready for collection at Ground Bay.`);
        pushToast(
          'Vehicle Ready for Collection',
          `${p.retrievalState.vehiclePlate} (${p.retrievalState.platformId}) at Ground Bay.`,
          'success'
        );
      }
      prevReadyRef.current = p.retrievalState.readyForCollection;
    },
    [announceVoice, pushToast]
  );

  const connectStream = useCallback(() => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    const es = systemApi.subscribeEvents({
      onOpen: () => {
        setApiStatus('connected');
        setApiError(null);
      },
      onSnapshot: (snap) => {
        setApiStatus('connected');
        setApiError(null);
        applyLiftSnapshot(snap.lift);
        applyParkingSnapshot(snap.parking);
      },
      onLift: (liftSnap) => {
        setApiStatus('connected');
        applyLiftSnapshot(liftSnap);
      },
      onParking: (parkSnap) => {
        setApiStatus('connected');
        applyParkingSnapshot(parkSnap);
      },
      onError: () => {
        void systemApi
          .getHealth()
          .then((h) => {
            if (!h?.ok) throw new Error('unhealthy');
          })
          .catch(() => {
            setApiStatus('disconnected');
            setApiError(`Lost connection to backend server (${API_BASE_URL}).`);
          });
      },
    });
    sseRef.current = es;
  }, [applyLiftSnapshot, applyParkingSnapshot]);

  const hydrateFromBackend = useCallback(async () => {
    setApiStatus('loading');
    setApiError(null);
    try {
      const [floorsData, liftData, parkingData] = await Promise.all([
        liftApi.getFloors(),
        liftApi.getStatus(),
        parkingApi.getStatus(),
      ]);
      setAvailableFloors(floorsData);
      applyLiftSnapshot(liftData);
      applyParkingSnapshot(parkingData);
      setApiStatus('connected');
      setOperationalFeedback('Connected to NEXMOVE Backend API · SQLite Persistence Active');
      setLastVoiceCaption('NEXMOVE connected to backend server. Select any floor or operate rotary carousel.');
      connectStream();
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to reach backend API.';
      setApiStatus('disconnected');
      setApiError(msg);
      setOperationalFeedback(`Server Disconnected: ${msg}`);
    }
  }, [applyLiftSnapshot, applyParkingSnapshot, connectStream]);

  useEffect(() => {
    void hydrateFromBackend();
    return () => {
      sseRef.current?.close();
    };
  }, [hydrateFromBackend]);

  const handleApiError = useCallback(
    (err: unknown, fallbackTitle: string) => {
      if (err instanceof ApiClientError) {
        if (err.status === 0) {
          setApiStatus('disconnected');
          setApiError(err.message);
          pushToast('Server Disconnected', err.message, 'emergency');
        } else {
          const sev: SeverityLevel =
            err.code.includes('EMERGENCY') || err.code.includes('EXCEEDED') ? 'emergency' : 'warning';
          pushToast(fallbackTitle, err.message, sev);
          announceVoice(err.message, sev === 'emergency');
        }
        return err.message;
      }
      const msg = err instanceof Error ? err.message : 'Unexpected client error';
      pushToast(fallbackTitle, msg, 'warning');
      return msg;
    },
    [announceVoice, pushToast]
  );

  const togglePref = useCallback(
    (key: keyof AccessibilityPrefs) => {
      setPrefs((prev) => {
        const next = !prev[key];
        const names: Record<keyof AccessibilityPrefs, string> = {
          highContrast: 'High-Contrast Mode',
          largeText: 'Large-Text Mode',
          reducedMotion: 'Reduced Motion',
          voiceFeedback: 'Voice Feedback',
        };
        pushToast(names[key], `${next ? 'Enabled' : 'Disabled'}.`, 'info');
        return { ...prev, [key]: next };
      });
    },
    [pushToast]
  );

  // =========================================================================
  // SMART LIFT API-DRIVEN ACTIONS
  // =========================================================================
  const addFloorToQueue = useCallback(
    (floor: FloorId) => {
      void (async () => {
        try {
          setIsBusy(true);
          const next = await liftApi.addFloor(floor);
          applyLiftSnapshot(next);
          if (next.queuedStops.length === 0 && next.confirmedDestination === floor) {
            announceVoice(`Floor ${floor} selected. Backend started lift simulation toward Floor ${floor}.`);
            pushToast('Auto-Dispatch Started', `Moving to Floor ${floor}. Tap more floors to queue next stops.`, 'info');
          } else {
            announceVoice(`Appended Floor ${floor} to persistent FIFO queue.`);
            pushToast('Queued in FIFO Order', `Floor ${floor} added as upcoming stop #${next.queuedStops.length}.`, 'info');
          }
        } catch (err) {
          handleApiError(err, 'Floor Selection Rejected');
        } finally {
          setIsBusy(false);
        }
      })();
    },
    [announceVoice, applyLiftSnapshot, handleApiError, pushToast]
  );

  const selectLiftFloor = addFloorToQueue;

  const removeFloorFromQueue = useCallback(
    (floor: FloorId) => {
      void (async () => {
        try {
          const next = await liftApi.removeFloor(floor);
          applyLiftSnapshot(next);
          announceVoice(`Removed Floor ${floor} from FIFO queue.`);
          pushToast('Destination Removed', `Floor ${floor} removed from sequential queue.`, 'info');
        } catch (err) {
          handleApiError(err, 'Remove Blocked');
        }
      })();
    },
    [announceVoice, applyLiftSnapshot, handleApiError, pushToast]
  );

  const clearFloorQueue = useCallback(() => {
    void (async () => {
      try {
        const next = await liftApi.clearQueue();
        applyLiftSnapshot(next);
        announceVoice('Queue cleared.');
        pushToast('Queue Cleared', 'Destination queue cleared in database.', 'info');
      } catch (err) {
        handleApiError(err, 'Clear Queue Failed');
      }
    })();
  }, [announceVoice, applyLiftSnapshot, handleApiError, pushToast]);

  const pauseQueueJourney = useCallback(() => {
    void (async () => {
      try {
        const next = await liftApi.pause();
        applyLiftSnapshot(next);
        announceVoice(`Journey paused at Floor ${next.currentFloor}.`);
        pushToast('Journey Paused', `Paused at Floor ${next.currentFloor}.`, 'warning');
      } catch (err) {
        handleApiError(err, 'Pause Failed');
      }
    })();
  }, [announceVoice, applyLiftSnapshot, handleApiError, pushToast]);

  const resumeQueueJourney = useCallback(() => {
    void (async () => {
      try {
        const next = await liftApi.resume();
        applyLiftSnapshot(next);
        announceVoice(`Journey resumed toward Floor ${next.confirmedDestination}.`);
        pushToast('Journey Resumed', `Continuing toward Floor ${next.confirmedDestination}.`, 'info');
      } catch (err) {
        handleApiError(err, 'Resume Failed');
      }
    })();
  }, [announceVoice, applyLiftSnapshot, handleApiError, pushToast]);

  const cancelQueueJourney = useCallback(() => {
    void (async () => {
      try {
        const next = await liftApi.cancel();
        applyLiftSnapshot(next);
        announceVoice(`Journey cancelled at Floor ${next.currentFloor}.`);
        pushToast('Journey Cancelled', `Holding at Floor ${next.currentFloor}.`, 'warning');
      } catch (err) {
        handleApiError(err, 'Cancel Failed');
      }
    })();
  }, [announceVoice, applyLiftSnapshot, handleApiError, pushToast]);

  const callLift = useCallback(() => {
    if (lift.journeyStatus === 'PAUSED') {
      resumeQueueJourney();
      return;
    }
    addFloorToQueue('G');
  }, [addFloorToQueue, lift.journeyStatus, resumeQueueJourney]);

  const stepLiftDirection = useCallback(
    (dir: 'UP' | 'DOWN') => {
      void (async () => {
        try {
          const next = await liftApi.stepDirection(dir);
          applyLiftSnapshot(next);
        } catch (err) {
          handleApiError(err, 'Step Blocked');
        }
      })();
    },
    [applyLiftSnapshot, handleApiError]
  );

  const openLiftDoors = useCallback(() => {
    void (async () => {
      try {
        const next = await liftApi.openDoors();
        applyLiftSnapshot(next);
        announceVoice(`Cabin doors open at Floor ${next.currentFloor}.`);
        pushToast('Doors Open', `LIFT-01 doors opened at Floor ${next.currentFloor}.`, 'success');
      } catch (err) {
        handleApiError(err, 'Door Open Blocked');
      }
    })();
  }, [announceVoice, applyLiftSnapshot, handleApiError, pushToast]);

  const closeLiftDoors = useCallback(() => {
    void (async () => {
      try {
        const next = await liftApi.closeDoors();
        applyLiftSnapshot(next);
        announceVoice(`Closing cabin doors at Floor ${next.currentFloor}.`);
        pushToast('Doors Closed', `Cabin secured at Floor ${next.currentFloor}.`, 'info');
      } catch (err) {
        handleApiError(err, 'Close Doors Blocked');
      }
    })();
  }, [announceVoice, applyLiftSnapshot, handleApiError, pushToast]);

  const toggleHoldDoors = useCallback(() => {
    void (async () => {
      try {
        const next = await liftApi.toggleHold();
        applyLiftSnapshot(next);
        pushToast(next.doorHoldActive ? 'Door Hold Engaged' : 'Door Hold Released', 'Updated via API.', 'info');
      } catch (err) {
        handleApiError(err, 'Hold Failed');
      }
    })();
  }, [applyLiftSnapshot, handleApiError, pushToast]);

  const adjustPassengers = useCallback(
    (delta: number) => {
      void (async () => {
        try {
          const next = await liftApi.adjustPassengers(delta);
          applyLiftSnapshot(next);
        } catch (err) {
          handleApiError(err, 'Load Adjust Error');
        }
      })();
    },
    [applyLiftSnapshot, handleApiError]
  );

  const triggerEmergencySimulation = useCallback(
    (action: EmergencyActionType) => {
      void (async () => {
        try {
          const next = await liftApi.triggerEmergency(action);
          applyLiftSnapshot(next);
          const msg = `DEMO ALERT: ${action} triggered (backend simulation only — real emergency services not contacted).`;
          announceVoice(msg, true);
          pushToast(`Simulated: ${action}`, 'Emergency hold active.', 'emergency');
        } catch (err) {
          handleApiError(err, 'Emergency Action Error');
        }
      })();
    },
    [announceVoice, applyLiftSnapshot, handleApiError, pushToast]
  );

  const resolveEmergencySimulation = useCallback(() => {
    void (async () => {
      try {
        const next = await liftApi.resolveEmergency();
        applyLiftSnapshot(next);
        announceVoice('Emergency simulation cleared.');
        pushToast('Emergency Cleared', 'LIFT-01 returned to normal standby.', 'success');
      } catch (err) {
        handleApiError(err, 'Resolve Error');
      }
    })();
  }, [announceVoice, applyLiftSnapshot, handleApiError, pushToast]);

  // =========================================================================
  // ROTARY STACK PARKING API-DRIVEN ACTIONS
  // =========================================================================
  const rotateClockwise = useCallback(() => {
    void (async () => {
      try {
        const snap = await parkingApi.rotate('CLOCKWISE');
        applyParkingSnapshot(snap);
        announceVoice('Carousel rotating clockwise.');
      } catch (err) {
        handleApiError(err, 'Conflicting Direction Blocked');
      }
    })();
  }, [announceVoice, applyParkingSnapshot, handleApiError]);

  const rotateAnticlockwise = useCallback(() => {
    void (async () => {
      try {
        const snap = await parkingApi.rotate('ANTICLOCKWISE');
        applyParkingSnapshot(snap);
        announceVoice('Carousel rotating anticlockwise.');
      } catch (err) {
        handleApiError(err, 'Conflicting Direction Blocked');
      }
    })();
  }, [announceVoice, applyParkingSnapshot, handleApiError]);

  const stopRotation = useCallback(() => {
    void (async () => {
      try {
        const snap = await parkingApi.rotate('STOP');
        applyParkingSnapshot(snap);
        announceVoice(`Carousel stopped at ${snap.groundBayPlatformId}.`);
        pushToast('Carousel Stopped', `Ground bay aligned at ${snap.groundBayPlatformId}.`, 'info');
      } catch (err) {
        handleApiError(err, 'Stop Error');
      }
    })();
  }, [announceVoice, applyParkingSnapshot, handleApiError, pushToast]);

  const rotateToPlatform = useCallback(
    (platformId: string) => {
      void (async () => {
        try {
          setSelectedPlatformId(platformId);
          const snap = await parkingApi.rotate('INDEX', platformId);
          applyParkingSnapshot(snap);
          announceVoice(`Indexing ${platformId} to Ground Retrieval Bay.`);
        } catch (err) {
          handleApiError(err, 'Index Error');
        }
      })();
    },
    [announceVoice, applyParkingSnapshot, handleApiError]
  );

  const parkVehicle = useCallback(
    async (payload: {
      plate: string;
      vehicleType: VehicleType;
      heightM: number;
      lengthM: number;
      weightKg: number;
      platformId: string;
    }) => {
      try {
        setIsBusy(true);
        const res = await parkingApi.parkVehicle({
          registrationNumber: payload.plate,
          vehicleType: payload.vehicleType,
          heightM: payload.heightM,
          lengthM: payload.lengthM,
          weightKg: payload.weightKg,
          platformId: payload.platformId,
        });
        applyParkingSnapshot(res.state);
        setSelectedPlatformId(payload.platformId);
        announceVoice(`Vehicle ${res.ticket.vehiclePlate} parked on Platform ${payload.platformId}.`);
        pushToast('Parking Confirmed', `${res.ticket.vehiclePlate} loaded on ${payload.platformId}`, 'success');
        return { ok: true, ticket: res.ticket };
      } catch (err) {
        const msg = handleApiError(err, 'Parking Rejected');
        return { ok: false, error: msg };
      } finally {
        setIsBusy(false);
      }
    },
    [announceVoice, applyParkingSnapshot, handleApiError, pushToast]
  );

  const startVehicleRetrieval = useCallback(
    async (query: string) => {
      try {
        setIsBusy(true);
        const snap = await parkingApi.retrieveVehicle(query);
        applyParkingSnapshot(snap);
        if (snap.retrievalState.platformId) {
          setSelectedPlatformId(snap.retrievalState.platformId);
        }
        announceVoice(`Retrieving vehicle on ${snap.retrievalState.platformId}. Carousel rotating to ground bay.`);
        return { ok: true };
      } catch (err) {
        const msg = handleApiError(err, 'Retrieval Rejected');
        return { ok: false, error: msg };
      } finally {
        setIsBusy(false);
      }
    },
    [announceVoice, applyParkingSnapshot, handleApiError]
  );

  const completeVehicleCollection = useCallback(() => {
    void (async () => {
      try {
        const snap = await parkingApi.completeCollection();
        applyParkingSnapshot(snap);
        announceVoice('Collection complete. Platform freed to Available.');
        pushToast('Collection Complete', 'Platform returned to Available in database.', 'success');
      } catch (err) {
        handleApiError(err, 'Collection Error');
      }
    })();
  }, [announceVoice, applyParkingSnapshot, handleApiError, pushToast]);

  const updatePlatformStatusNote = useCallback(
    (platformId: string, status: 'Available' | 'Maintenance') => {
      void (async () => {
        try {
          const snap = await parkingApi.updatePlatformStatus(platformId, status);
          applyParkingSnapshot(snap);
          pushToast(`Platform ${platformId} Updated`, `Status set to ${status}.`, status === 'Maintenance' ? 'warning' : 'success');
        } catch (err) {
          handleApiError(err, 'Update Error');
        }
      })();
    },
    [applyParkingSnapshot, handleApiError, pushToast]
  );

  const clearLatestTicket = useCallback(() => {
    void (async () => {
      try {
        const snap = await parkingApi.clearTicket();
        applyParkingSnapshot(snap);
      } catch {
        setLatestTicket(null);
      }
    })();
  }, [applyParkingSnapshot]);

  const resetAllDemoData = useCallback(() => {
    void (async () => {
      try {
        const res = await systemApi.resetDatabase();
        applyLiftSnapshot(res.lift);
        applyParkingSnapshot(res.parking);
        setSelectedPlatformId('P02');
        announceVoice('SQLite demo database reset to baseline.');
        pushToast('Demo Reset Complete', 'Backend SQLite database restored to sample state.', 'info');
      } catch (err) {
        handleApiError(err, 'Reset Error');
      }
    })();
  }, [announceVoice, applyLiftSnapshot, applyParkingSnapshot, handleApiError, pushToast]);

  const processVoiceCommand = useCallback(
    (phrase: string) => {
      const cmd = phrase.trim().toLowerCase();
      if (!cmd) return;
      if (cmd.includes('pause')) {
        setActiveModule('lift');
        pauseQueueJourney();
        return;
      }
      if (cmd.includes('resume')) {
        setActiveModule('lift');
        resumeQueueJourney();
        return;
      }
      if (cmd.includes('open door')) {
        setActiveModule('lift');
        openLiftDoors();
        return;
      }
      if (cmd.includes('close door')) {
        setActiveModule('lift');
        closeLiftDoors();
        return;
      }
      if (cmd.includes('hold')) {
        setActiveModule('lift');
        toggleHoldDoors();
        return;
      }
      if (cmd.includes('basement') || cmd.includes('b1')) {
        setActiveModule('lift');
        addFloorToQueue('B1');
        return;
      }
      if (cmd.includes('ground') || cmd.includes('lobby')) {
        setActiveModule('lift');
        addFloorToQueue('G');
        return;
      }
      const m = cmd.match(/\b(10|[1-9])\b/);
      if (m) {
        setActiveModule('lift');
        addFloorToQueue(m[1] as FloorId);
        return;
      }
      if (cmd.includes('anti') || cmd.includes('counter')) {
        setActiveModule('parking');
        rotateAnticlockwise();
        return;
      }
      if (cmd.includes('clockwise') || cmd.includes('rotate')) {
        setActiveModule('parking');
        rotateClockwise();
        return;
      }
      if (cmd.includes('stop')) {
        stopRotation();
        return;
      }
      pushToast('Voice Command', 'Say "Floor 5", "Open door", "Pause", "Rotate clockwise", or "Stop".', 'info');
    },
    [
      addFloorToQueue,
      closeLiftDoors,
      openLiftDoors,
      pauseQueueJourney,
      pushToast,
      resumeQueueJourney,
      rotateAnticlockwise,
      rotateClockwise,
      stopRotation,
      toggleHoldDoors,
    ]
  );

  const nextFloorLabel = useMemo(() => {
    if (lift.confirmedDestination) return `Floor ${lift.confirmedDestination}`;
    if (lift.queuedStops.length > 0) return `Queue: ${lift.queuedStops[0]}`;
    return 'STANDBY';
  }, [lift.confirmedDestination, lift.queuedStops]);

  const value: MobilityContextValue = {
    activeModule,
    setActiveModule,
    currentTime,
    apiStatus,
    apiError,
    isBusy,
    reconnectBackend: hydrateFromBackend,
    availableFloors,
    prefs,
    togglePref,
    lastVoiceCaption,
    announceVoice,
    processVoiceCommand,
    toasts,
    dismissToast,
    pushToast,
    operationalFeedback,
    lift,
    nextFloorLabel,
    estimatedJourneySeconds: lift.etaSeconds,
    selectLiftFloor,
    addFloorToQueue,
    removeFloorFromQueue,
    clearFloorQueue,
    pauseQueueJourney,
    resumeQueueJourney,
    cancelQueueJourney,
    callLift,
    stepLiftDirection,
    openLiftDoors,
    closeLiftDoors,
    toggleHoldDoors,
    adjustPassengers,
    triggerEmergencySimulation,
    resolveEmergencySimulation,
    platforms,
    selectedPlatformId,
    setSelectedPlatformId,
    groundBayPlatformId,
    carouselAngleDeg,
    rotationDirection,
    retrievalState,
    latestTicket,
    clearLatestTicket,
    rotateClockwise,
    rotateAnticlockwise,
    stopRotation,
    rotateToPlatform,
    parkVehicle,
    startVehicleRetrieval,
    completeVehicleCollection,
    updatePlatformStatusNote,
    resetAllDemoData,
  };

  return (
    <MotionConfig reducedMotion={prefs.reducedMotion ? 'always' : 'user'}>
      <MobilityContext.Provider value={value}>{children}</MobilityContext.Provider>
    </MotionConfig>
  );
};

export function useMobility(): MobilityContextValue {
  const ctx = useContext(MobilityContext);
  if (!ctx) throw new Error('useMobility must be used inside MobilityProvider');
  return ctx;
}
