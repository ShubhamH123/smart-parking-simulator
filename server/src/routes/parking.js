import { Router } from "express";
import { Slot } from "../models/Slot.js";
import { Booking } from "../models/Booking.js";
import { SensorEvent } from "../models/SensorEvent.js";
import { SystemState } from "../models/SystemState.js";
import { requireAuth } from "../middleware/auth.js";
import { pushSensorEvent, randomPlate } from "../utils/seed.js";

const router = Router();

function serializeSlot(s) {
  return {
    id: s.id,
    floor: s.floor,
    row: s.row,
    index: s.index,
    status: s.status,
    vehicle: s.vehicle,
    isEV: s.isEV,
  };
}

function serializeEvent(e) {
  return {
    id: String(e._id),
    ts: e.ts,
    kind: e.kind,
    slotId: e.slotId,
    message: e.message,
  };
}

function serializeBooking(b) {
  return {
    id: String(b._id),
    slotId: b.slotId,
    floor: b.floor,
    vehicleNumber: b.vehicleNumber,
    vehicleType: b.vehicleType,
    durationHours: b.durationHours,
    createdAt: b.createdAt,
    expiresAt: b.expiresAt,
    userEmail: b.userEmail,
    userName: b.userName,
    amount: b.amount,
    status: b.status,
  };
}

// Public summary for the landing page counters
router.get("/summary", async (_req, res, next) => {
  try {
    const [totalSlots, availableSlots, metrics] = await Promise.all([
      Slot.countDocuments(),
      Slot.countDocuments({ status: { $in: ["available", "ev"] } }),
      SystemState.findOne({ key: "metrics" }).lean(),
    ]);
    res.json({
      totalSlots,
      availableSlots,
      energyKwh: metrics?.energyKwh ?? 142.5,
      revenue: metrics?.revenue ?? 0,
    });
  } catch (err) {
    next(err);
  }
});

// Full live parking state for authenticated app shell
router.get("/state", requireAuth, async (req, res, next) => {
  try {
    const bookingQuery = req.user.role === "admin" ? {} : { userId: req.user._id };
    const [slots, bookings, sensorLog, metrics] = await Promise.all([
      Slot.find().sort({ floor: 1, row: 1, index: 1 }).lean(),
      Booking.find(bookingQuery).sort({ createdAt: -1 }).lean(),
      SensorEvent.find().sort({ ts: -1 }).limit(30).lean(),
      SystemState.findOne({ key: "metrics" }).lean(),
    ]);
    res.json({
      slots: slots.map(serializeSlot),
      bookings: bookings.map(serializeBooking),
      sensorLog: sensorLog.map(serializeEvent),
      energyKwh: metrics?.energyKwh ?? 142.5,
      revenue: metrics?.revenue ?? 0,
      gateOpen: (metrics?.gateOpenUntil ?? 0) > Date.now(),
    });
  } catch (err) {
    next(err);
  }
});

// Simulate one sensor tick directly in MongoDB so all tabs/users see live updates
router.post("/tick", requireAuth, async (_req, res, next) => {
  try {
    const eligible = await Slot.find({ status: { $in: ["available", "occupied"] } }).lean();
    const flips = 1 + Math.floor(Math.random() * 2);
    const events = [];

    for (let k = 0; k < flips && eligible.length > 0; k++) {
      const idx = Math.floor(Math.random() * eligible.length);
      const picked = eligible.splice(idx, 1)[0];
      if (!picked || picked.isEV || picked.status === "reserved") continue;

      if (picked.status === "available") {
        const vehicle = randomPlate();
        const updated = await Slot.findOneAndUpdate(
          { id: picked.id, status: "available" },
          { $set: { status: "occupied", vehicle } },
          { new: true },
        );
        if (updated) {
          events.push(
            await pushSensorEvent({
              kind: "IR",
              slotId: picked.id,
              message: `Vehicle detected at ${picked.id}`,
            }),
          );
        }
      } else if (picked.status === "occupied") {
        const updated = await Slot.findOneAndUpdate(
          { id: picked.id, status: "occupied" },
          { $set: { status: "available" }, $unset: { vehicle: "" } },
          { new: true },
        );
        if (updated) {
          events.push(
            await pushSensorEvent({
              kind: "Ultrasonic",
              slotId: picked.id,
              message: `${picked.id} cleared — slot available`,
            }),
          );
        }
      }
    }

    const energyBump = +(Math.random() * 0.4).toFixed(2);
    const metrics = await SystemState.findOneAndUpdate(
      { key: "metrics" },
      { $inc: { energyKwh: energyBump } },
      { new: true, upsert: true },
    ).lean();

    const [slots, sensorLog] = await Promise.all([
      Slot.find().sort({ floor: 1, row: 1, index: 1 }).lean(),
      SensorEvent.find().sort({ ts: -1 }).limit(30).lean(),
    ]);

    res.json({
      slots: slots.map(serializeSlot),
      sensorLog: sensorLog.map(serializeEvent),
      energyKwh: +(metrics?.energyKwh ?? 142.5).toFixed(2),
      gateOpen: (metrics?.gateOpenUntil ?? 0) > Date.now(),
    });
  } catch (err) {
    next(err);
  }
});

// Aggregated analytics from MongoDB
router.get("/analytics", requireAuth, async (req, res, next) => {
  try {
    const [slots, vehicleAgg, recentBookings] = await Promise.all([
      Slot.find().lean(),
      Booking.aggregate([
        { $group: { _id: "$vehicleType", count: { $sum: 1 }, revenue: { $sum: "$amount" } } },
      ]),
      Booking.find(req.user.role === "admin" ? {} : { userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    const occupancy = [
      { name: "Available", value: slots.filter((s) => s.status === "available").length },
      { name: "Occupied", value: slots.filter((s) => s.status === "occupied").length },
      { name: "Reserved", value: slots.filter((s) => s.status === "reserved").length },
      { name: "EV", value: slots.filter((s) => s.status === "ev").length },
    ];

    const mixMap = { car: 0, bike: 0, suv: 0, ev: 0 };
    for (const row of vehicleAgg) {
      if (row._id in mixMap) mixMap[row._id] = row.count;
    }

    res.json({
      occupancy,
      vehicleMix: Object.entries(mixMap).map(([name, value]) => ({
        name: name.toUpperCase(),
        value,
      })),
      totalBookings: recentBookings.length,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
