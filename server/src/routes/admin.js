import { Router } from "express";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Booking } from "../models/Booking.js";
import { Slot } from "../models/Slot.js";
import { SystemState } from "../models/SystemState.js";
import { SensorEvent } from "../models/SensorEvent.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { pushSensorEvent } from "../utils/seed.js";

const router = Router();
const ALLOWED_COLLECTIONS = new Set(["users", "slots", "bookings", "sensorevents", "systemstates"]);

// All admin routes enforce JWT + admin role on the server
router.use(requireAuth, requireAdmin);

// Admin overview + all bookings + active slots
router.get("/overview", async (_req, res, next) => {
  try {
    const [customersCount, totalBookings, metrics, slots, sensorLog] = await Promise.all([
      User.countDocuments(),
      Booking.countDocuments(),
      SystemState.findOne({ key: "metrics" }).lean(),
      Slot.find().sort({ floor: 1, row: 1, index: 1 }).lean(),
      SensorEvent.find().sort({ ts: -1 }).limit(15).lean(),
    ]);
    res.json({
      customersCount,
      totalBookings,
      revenue: metrics?.revenue ?? 0,
      energyKwh: metrics?.energyKwh ?? 142.5,
      activeSlots: slots.filter((s) => s.status !== "available").length,
      sensorLog: sensorLog.map((e) => ({
        id: String(e._id),
        ts: e.ts,
        kind: e.kind,
        slotId: e.slotId,
        message: e.message,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// List registered customer details with aggregated booking stats (never exposes passwordHash)
router.get("/customers", async (_req, res, next) => {
  try {
    const [users, bookingStats] = await Promise.all([
      User.find().select("-passwordHash").sort({ createdAt: -1 }).lean(),
      Booking.aggregate([
        {
          $group: {
            _id: "$userId",
            bookingsCount: { $sum: 1 },
            totalSpent: { $sum: "$amount" },
            vehicles: { $addToSet: "$vehicleNumber" },
            lastBookingAt: { $max: "$createdAt" },
          },
        },
      ]),
    ]);

    const statsByUser = new Map(bookingStats.map((b) => [String(b._id), b]));

    const customers = users.map((u) => {
      const s = statsByUser.get(String(u._id));
      return {
        id: String(u._id),
        name: u.name,
        email: u.email,
        phone: u.phone || "",
        role: u.role,
        joinedAt: u.createdAt,
        bookingsCount: s?.bookingsCount ?? 0,
        totalSpent: s?.totalSpent ?? 0,
        vehicles: s?.vehicles ?? [],
        lastBookingAt: s?.lastBookingAt ?? null,
      };
    });

    res.json({ customers });
  } catch (err) {
    next(err);
  }
});

// Release a slot cleanly (EV slots revert to "ev")
router.post("/slots/:slotId/release", async (req, res, next) => {
  try {
    const slot = await Slot.findOne({ id: req.params.slotId });
    if (!slot) return res.status(404).json({ error: "Slot not found" });

    const nextStatus = slot.isEV ? "ev" : "available";
    slot.status = nextStatus;
    slot.vehicle = undefined;
    await slot.save();

    await Booking.updateMany(
      { slotId: slot.id, status: "active" },
      { $set: { status: "completed" } },
    );

    const evt = await pushSensorEvent({
      kind: "Ultrasonic",
      slotId: slot.id,
      message: `${slot.id} released by admin — ${nextStatus === "ev" ? "EV charger available" : "slot available"}`,
    });

    res.json({
      slot: {
        id: slot.id,
        floor: slot.floor,
        row: slot.row,
        index: slot.index,
        status: slot.status,
        vehicle: slot.vehicle,
        isEV: slot.isEV,
      },
      event: {
        id: String(evt._id),
        ts: evt.ts,
        kind: evt.kind,
        slotId: evt.slotId,
        message: evt.message,
      },
    });
  } catch (err) {
    next(err);
  }
});

// phpMyAdmin-style database metadata + collection counts queried live from MongoDB
router.get("/database", async (_req, res, next) => {
  try {
    const db = mongoose.connection.db;
    const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
    let dbPath = isProd ? "hidden in production" : "unknown";
    let mongoVersion = "unknown";
    try {
      if (!isProd) {
        const cmd = await db.admin().command({ getCmdLineOpts: 1 });
        dbPath = cmd?.parsed?.storage?.dbPath || "unknown";
      }
      const info = await db.admin().command({ buildInfo: 1 });
      mongoVersion = info?.version || "unknown";
    } catch {
      // Some managed hosts restrict admin commands
    }

    const colInfos = await db.listCollections().toArray();
    const collections = await Promise.all(
      colInfos
        .map((c) => c.name)
        .filter((name) => ALLOWED_COLLECTIONS.has(name))
        .sort()
        .map(async (name) => ({
          name,
          count: await db.collection(name).countDocuments(),
        })),
    );

    res.json({
      connected: mongoose.connection.readyState === 1,
      host: mongoose.connection.host,
      port: mongoose.connection.port,
      database: mongoose.connection.name,
      mongoVersion,
      storagePath: dbPath,
      collections,
      relations: [
        { from: "bookings.userId", to: "users._id", kind: "Many-to-One (ObjectId ref)" },
        { from: "bookings.slotId", to: "slots.id", kind: "Many-to-One (logical key)" },
        { from: "sensorevents.slotId", to: "slots.id", kind: "Many-to-One (optional)" },
      ],
    });
  } catch (err) {
    next(err);
  }
});

// Browse documents inside one allowed collection (passwordHash masked)
router.get("/database/:collection", async (req, res, next) => {
  try {
    const name = req.params.collection;
    if (!ALLOWED_COLLECTIONS.has(name)) {
      return res.status(400).json({ error: "Invalid collection name" });
    }
    const db = mongoose.connection.db;
    const docs = await db
      .collection(name)
      .find()
      .sort({ _id: -1 })
      .limit(25)
      .toArray();

    const sanitized = docs.map((d) => {
      if (name === "users" && "passwordHash" in d) {
        return { ...d, passwordHash: "[bcrypt hash hidden]" };
      }
      return d;
    });

    res.json({ collection: name, count: sanitized.length, documents: sanitized });
  } catch (err) {
    next(err);
  }
});

export default router;
