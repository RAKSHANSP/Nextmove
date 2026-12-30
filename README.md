# NEXMOVE – Smart Mobility Management System (Full-Stack)

Full-stack **Smart Lift Operations** and **Smart Rotary Stack Parking** management platform with separated React + TypeScript + Vite **Frontend** (`:5173`) and Node.js + Express + TypeScript + SQLite **Backend** (`:5000`).

> [!IMPORTANT]
> **Simulation Scope**: All elevator shaft movement, FIFO stop sequencing, door interlocks, rotary tower rotations, vehicle checks, and emergency alerts are software simulations stored in SQLite. NEXMOVE does not connect to or control real elevators, parking hardware, or emergency responders.

---

## Project Architecture & Folder Structure

```text
NEXMOVE/
├── .gitignore
├── package.json                 # Convenience root scripts (install:all, dev, build)
├── README.md
├── backend/
│   ├── .env                     # PORT=5000, CORS_ORIGIN, DB_PATH=./data/nexmove.db
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   ├── data/nexmove.db          # Auto-created SQLite persistent database
│   └── src/
│       ├── config/env.ts
│       ├── db/
│       │   ├── database.ts      # SqliteAdapter implementing abstract DatabaseAdapter (PostgreSQL-ready)
│       │   ├── schema.ts        # Normalized 8-table schema
│       │   └── seed.ts          # Initial LIFT-01 + P01-P12 + fleet seed
│       ├── events/sseHub.ts     # Server-Sent Events real-time push
│       ├── modules/
│       │   ├── lift/            # liftRepository, liftService (FIFO queue), liftController, liftRoutes
│       │   ├── parking/         # parkingRepository, parkingService (P01-P12), parkingController, parkingRoutes
│       │   └── system/          # systemRepository, systemService, systemController, systemRoutes
│       ├── utils/
│       │   ├── errors.ts
│       │   └── validation.ts
│       └── server.ts
└── frontend/
    ├── .env                     # VITE_API_URL=http://localhost:5000/api
    ├── .env.example
    ├── package.json
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── vite.config.ts           # Vite dev server on port 5173
    └── src/
        ├── services/api.ts      # Centralized REST + SSE API client
        ├── context/MobilityContext.tsx
        ├── components/          # Preserved HMI panels, Elevator Shaft & Rotary Carousel
        └── pages/
```

---

## SQLite Database Schema (`backend/src/db/schema.ts`)

1. `lifts`: Passenger cabin state, current floor, active destination, journey state, door status, passenger load, ETA, emergency flags.
2. `lift_queues`: Persistent FIFO destination queue (`seq_order`, `status`, `journey_id`, FK to `lifts.id`) ensuring strict selection-order traversal across server restarts.
3. `lift_journey_history`: Permanent log of completed and cancelled elevator leg trips.
4. `parking_platforms`: 12 stack cradles (`P01–P12`), tolerances (`max_weight_kg`, `max_height_m`, `max_length_m`), status (`Available | Occupied | Reserved | Maintenance`).
5. `vehicles`: Registered vehicles (`registration_number` unique, `vehicle_type`, dimensions, weight).
6. `parking_bookings`: Active assignments enforcing `UNIQUE(platform_id)` and `UNIQUE(vehicle_id)` FK locks against double booking.
7. `parking_history`: Chronological park/retrieve ledger (`PARKED | RESERVED | RETRIEVED`).
8. `system_activity`: Operational audit feed across Lift, Parking, and Safety modules.

---

## REST API Endpoints (`http://localhost:5000/api`)

### Lift APIs (`/api/lift`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/lift/status` | Full elevator status, active floor, doors, occupancy & FIFO queue state |
| `GET` | `/api/lift/floors` | List available floors (`B1, G, 1–10`) |
| `GET` | `/api/lift/queue` | Get active floor, pending FIFO order, completed stops & sequence |
| `POST` | `/api/lift/queue` | Auto-start / append destination floor in strict FIFO order (blocks duplicates `409`) |
| `DELETE` | `/api/lift/queue/:id` | Remove upcoming destination floor from FIFO queue |
| `DELETE` | `/api/lift/queue` | Clear pending queue / idle reset |
| `POST` | `/api/lift/doors/open` | Open doors (`409` interlock when moving) |
| `POST` | `/api/lift/doors/close` | Close doors (`409` if Emergency Hold active) |
| `GET` | `/api/lift/history` | Completed lift leg history |
| `POST` | `/api/lift/pause` / `/resume` / `/cancel` / `/hold` / `/step` / `/emergency` | Journey pause/resume/cancel, door hold, single-step & emergency simulation controls |

### Rotary Parking APIs (`/api/parking`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/parking/status` | Carousel angle, direction, counts, retrieval stage & all 12 platforms |
| `GET` | `/api/parking/platforms` | All 12 platforms (supports `?status=Occupied` or `?status=Available`) |
| `GET` | `/api/parking/platforms/:id` | Inspect individual platform `P01–P12` |
| `POST` | `/api/parking/vehicles` | Validate registration, dimensions, payload weight & list compatible bays |
| `POST` | `/api/parking/park` | Lock platform, save booking, rotate carousel & issue QR booking ticket |
| `POST` | `/api/parking/retrieve` | Locate occupied vehicle & rotate carousel to Ground Retrieval Position |
| `POST` | `/api/parking/retrieve/complete` | Release booking, free platform to `Available`, log retrieval history |
| `POST` | `/api/parking/rotate` | Manual `CLOCKWISE`, `ANTICLOCKWISE`, `STOP`, or `INDEX` rotation with conflict checks |
| `GET` | `/api/parking/history` | Chronological vehicle park & retrieval ledger |

### System APIs (`/api`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service & SQLite database health check |
| `GET` | `/api/dashboard/stats` | Combined Lift & Rotary Parking live metrics |
| `GET` | `/api/dashboard/activity` | Recent `system_activity` log entries |
| `GET` | `/api/events` | Server-Sent Events (SSE) stream for live push telemetry |
| `POST` | `/api/system/reset` | Restore database seed data |

---

## Installation & Execution Commands

### Option 1 — Run Independently (Recommended)

**Backend (`http://localhost:5000`)**
```bash
cd NEXMOVE/backend
npm install
npm run dev
```

**Frontend (`http://localhost:5173`)**
```bash
cd NEXMOVE/frontend
npm install
npm run dev
```

### Option 2 — Root Convenience Commands
```bash
cd NEXMOVE
npm run install:all
npm run dev
```
