// Smart Parking Simulator — global state store connected to Express + MongoDB.

import { create } from "zustand";
import { apiRequest } from "@/lib/api";

export type SlotStatus = "available" | "occupied" | "reserved" | "ev";
export type VehicleType = "car" | "bike" | "suv" | "ev";

export interface Slot {
  id: string; // e.g. "F1-A07"
  floor: number;
  row: string; // A,B,C,D
  index: number; // 1..N
  status: SlotStatus;
  vehicle?: string; // license plate when occupied/reserved
  isEV?: boolean;
}

export interface Booking {
  id: string;
  slotId: string;
  floor: number;
  vehicleNumber: string;
  vehicleType: VehicleType;
  durationHours: number;
  createdAt: number;
  expiresAt: number;
  userEmail: string;
  userName?: string;
  amount: number;
  status: "active" | "completed" | "cancelled";
}

export interface SensorEvent {
  id: string;
  ts: number;
  kind: "IR" | "Ultrasonic" | "RFID" | "Gate";
  slotId?: string;
  message: string;
}

const FLOORS = 3;
const ROWS = ["A", "B", "C", "D"];
const PER_ROW = 8;

interface ParkingStateResponse {
  slots: Slot[];
  bookings: Booking[];
  sensorLog: SensorEvent[];
  energyKwh: number;
  revenue: number;
  gateOpen: boolean;
}

interface ParkingState {
  slots: Slot[];
  bookings: Booking[];
  sensorLog: SensorEvent[];
  energyKwh: number;
  revenue: number;
  gateOpen: boolean;
  loaded: boolean;
  loading: boolean;
  error: string | null;
  // actions
  loadState: () => Promise<void>;
  tick: () => Promise<void>;
  bookSlot: (input: {
    slotId: string;
    vehicleNumber: string;
    vehicleType: VehicleType;
    durationHours: number;
  }) => Promise<Booking>;
  cancelBooking: (bookingId: string) => Promise<void>;
  releaseSlot: (slotId: string) => Promise<void>;
  openGate: (plate: string) => Promise<void>;
  reset: () => void;
}

let gateTimer: ReturnType<typeof setTimeout> | null = null;
let tickInFlight = false;

export const useParking = create<ParkingState>()((set, get) => ({
  slots: [],
  bookings: [],
  sensorLog: [],
  energyKwh: 0,
  revenue: 0,
  gateOpen: false,
  loaded: false,
  loading: false,
  error: null,

  loadState: async () => {
    set({ loading: true, error: null });
    try {
      const data = await apiRequest<ParkingStateResponse>("/api/parking/state");
      set({
        slots: data.slots,
        bookings: data.bookings,
        sensorLog: data.sensorLog,
        energyKwh: data.energyKwh,
        revenue: data.revenue,
        gateOpen: data.gateOpen,
        loaded: true,
        loading: false,
        error: null,
      });
    } catch (err) {
      set({
        loading: false,
        error: (err as Error).message,
      });
    }
  },

  tick: async () => {
    if (tickInFlight) return;
    tickInFlight = true;
    try {
      const data = await apiRequest<{
        slots: Slot[];
        sensorLog: SensorEvent[];
        energyKwh: number;
        gateOpen: boolean;
      }>("/api/parking/tick", { method: "POST" });
      set({
        slots: data.slots,
        sensorLog: data.sensorLog,
        energyKwh: data.energyKwh,
        gateOpen: data.gateOpen,
        loaded: true,
        error: null,
      });
    } catch (err) {
      set({ error: (err as Error).message });
    } finally {
      tickInFlight = false;
    }
  },

  bookSlot: async ({ slotId, vehicleNumber, vehicleType, durationHours }) => {
    const res = await apiRequest<{
      booking: Booking;
      revenue: number;
      gateOpen: boolean;
    }>("/api/bookings", {
      method: "POST",
      body: { slotId, vehicleNumber, vehicleType, durationHours },
    });

    set({
      slots: get().slots.map((s) =>
        s.id === slotId ? { ...s, status: "reserved", vehicle: res.booking.vehicleNumber } : s,
      ),
      bookings: [res.booking, ...get().bookings],
      revenue: res.revenue,
      gateOpen: res.gateOpen,
    });

    if (gateTimer) clearTimeout(gateTimer);
    gateTimer = setTimeout(() => set({ gateOpen: false }), 2500);

    // Sync latest sensor log from backend in background
    void get().loadState();
    return res.booking;
  },

  cancelBooking: async (bookingId) => {
    await apiRequest(`/api/bookings/${bookingId}`, { method: "DELETE" });
    await get().loadState();
  },

  releaseSlot: async (slotId) => {
    const res = await apiRequest<{ slot: Slot; event: SensorEvent }>(
      `/api/admin/slots/${encodeURIComponent(slotId)}/release`,
      { method: "POST" },
    );
    set({
      slots: get().slots.map((s) => (s.id === slotId ? res.slot : s)),
      bookings: get().bookings.map((b) =>
        b.slotId === slotId && b.status === "active" ? { ...b, status: "completed" } : b,
      ),
      sensorLog: [res.event, ...get().sensorLog].slice(0, 30),
    });
  },

  openGate: async (plate) => {
    const res = await apiRequest<{ gateOpen: boolean; event: SensorEvent }>(
      "/api/iot/gate/open",
      { method: "POST", body: { plate } },
    );
    set({
      gateOpen: res.gateOpen,
      sensorLog: [res.event, ...get().sensorLog].slice(0, 30),
    });
    if (gateTimer) clearTimeout(gateTimer);
    gateTimer = setTimeout(() => set({ gateOpen: false }), 2500);
  },

  reset: () => {
    if (gateTimer) {
      clearTimeout(gateTimer);
      gateTimer = null;
    }
    set({
      slots: [],
      bookings: [],
      sensorLog: [],
      energyKwh: 0,
      revenue: 0,
      gateOpen: false,
      loaded: false,
      loading: false,
      error: null,
    });
  },
}));

export const PARKING_META = { FLOORS, ROWS, PER_ROW, TOTAL: FLOORS * ROWS.length * PER_ROW };
