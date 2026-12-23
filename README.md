# SmartPark — Smart Parking Simulator

A full-stack smart parking management simulator combining live parking slot monitoring, slot booking, simulated IoT sensors and gate control, EV charging & energy tracking, analytics, and an admin console with a built-in MongoDB explorer.

## Tech Stack

**Frontend**
- React 19, TypeScript, Vite 7
- Tailwind CSS v4, Radix UI components, Lucide icons
- React Router v7, TanStack Query, Zustand
- React Hook Form + Zod, Recharts, Sonner

**Backend**
- Node.js (ES Modules), Express 4
- MongoDB with Mongoose 8
- JWT authentication (`jsonwebtoken`) and `bcryptjs` password hashing
- Zod request validation, CORS, `dotenv`

## Features & Pages

- **Public:** Landing page (`/`), Login (`/login`), and Signup (`/signup`) with live parking summary counters.
- **Dashboard (`/dashboard`):** Key occupancy, revenue, and energy overview metrics.
- **Live Status (`/live`) & Parking Map (`/map`):** Real-time slot states (`available`, `occupied`, `reserved`, `ev`) updated via simulated sensor ticks persisted in MongoDB.
- **Book a Slot (`/book`) & Bookings (`/bookings`):** Atomic slot reservations (`car`, `bike`, `suv`, `ev` for 1–12 hours) with automatic fare calculation and cancellation/slot release.
- **Analytics (`/analytics`):** Occupancy breakdown and vehicle mix charts powered by MongoDB aggregations.
- **IoT & Gate (`/iot`):** Live IR/Ultrasonic/RFID/Gate sensor event stream and remote gate trigger.
- **Energy & EV (`/eee`) & Interdisciplinary (`/interdisciplinary`):** Energy usage tracking and cross-domain system views.
- **Admin Console (`/admin`):** Role-protected customer stats, slot release controls, and a read-only MongoDB collection browser.
- **Profile (`/profile`):** View and update account details.

## Project Structure

```text
smart-parking-simulator/
├── index.html
├── vite.config.ts           # Dev server on :5173, proxies /api to :5000
├── .env.example             # Optional frontend VITE_API_URL override
├── src/
│   ├── App.tsx              # Routes and providers
│   ├── components/          # Layout, simulator, slot tiles, UI primitives
│   ├── layouts/             # Authenticated AppLayout shell
│   ├── lib/                 # API client and helpers
│   ├── pages/               # Application pages
│   └── store/               # Zustand auth & parking stores
└── server/
    ├── .env.example         # Backend environment variables template
    ├── scripts/
    │   └── start-mongo.ps1  # Windows helper to launch local mongod
    └── src/
        ├── index.js         # Express server entry point
        ├── config/db.js     # MongoDB connection & initial seeding
        ├── middleware/      # JWT & role guards
        ├── models/          # Mongoose models (User, Slot, Booking, SensorEvent, SystemState)
        ├── routes/          # auth, parking, bookings, iot, admin
        └── utils/seed.js    # Initial parking data seeding helpers
```

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 1. Install dependencies

```bash
npm install
npm --prefix server install
```

### 2. Configure environment variables

Copy the backend template to `server/.env` and set a strong `JWT_SECRET`:

```bash
cp server/.env.example server/.env
```

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/smart_parking
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
ADMIN_EMAILS=admin@smartpark.com
```

Accounts that sign up with an email listed in `ADMIN_EMAILS` (comma-separated) automatically receive the `admin` role.

Optionally, if deploying the frontend and backend separately, copy `.env.example` to `.env` and set `VITE_API_URL`.

### 3. Start MongoDB

If MongoDB isn't already running as a service, start it locally. On Windows, you can use the included helper script:

```powershell
.\server\scripts\start-mongo.ps1
```

### 4. Run the app

In one terminal, start the Express API (port `5000`):

```bash
npm run server
```

In a second terminal, start the Vite dev server (port `5173`):

```bash
npm run dev
```

Open http://localhost:5173 in your browser. Vite proxies `/api` requests to `http://localhost:5000`.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite frontend dev server |
| `npm run server` | Start the backend API with `node --watch` |
| `npm run server:start` | Start the backend API without watch mode |
| `npm run build` | Build the frontend for production (`dist/`) |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run lint` | Run ESLint |
| `npm run format` | Format files with Prettier |

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/signup` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT |
| `GET` | `/api/auth/me` | JWT | Get current authenticated user |
| `PATCH` | `/api/auth/profile` | JWT | Update name and phone |
| `GET` | `/api/parking/summary` | Public | Aggregate slot, energy, and revenue counts |
| `GET` | `/api/parking/state` | JWT | Full live slots, bookings, and sensor log |
| `POST` | `/api/parking/tick` | JWT | Simulate a sensor tick and persist changes |
| `GET` | `/api/parking/analytics` | JWT | Occupancy and vehicle-mix aggregations |
| `GET` | `/api/bookings` | JWT | List user bookings (`?all=true` for admins) |
| `POST` | `/api/bookings` | JWT | Atomically reserve a slot |
| `DELETE` | `/api/bookings/:id` | JWT | Cancel an active booking and release its slot |
| `GET` | `/api/iot/sensors` | JWT | Latest 30 sensor events |
| `POST` | `/api/iot/gate/open` | JWT | Trigger gate open and log event |
| `GET` | `/api/admin/overview` | Admin | System metrics and recent sensor events |
| `GET` | `/api/admin/customers` | Admin | Customer list with booking aggregates |
| `POST` | `/api/admin/slots/:slotId/release` | Admin | Force-release a slot |
| `GET` | `/api/admin/database` | Admin | MongoDB metadata and collection counts |
| `GET` | `/api/admin/database/:collection` | Admin | Browse recent documents (hashes masked) |
