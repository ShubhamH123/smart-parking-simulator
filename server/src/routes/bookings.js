import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Booking } from "../models/Booking.js";
import { Slot } from "../models/Slot.js";
import { SystemState } from "../models/SystemState.js";
import { requireAuth } from "../middleware/auth.js";
import { pushSensorEvent } from "../utils/seed.js";

const router = Router();

const createBookingSchema = z.object({
  slotId: z.string().trim().min(3),
  vehicleNumber: z
    .string()
    .trim()
    .regex(/^[A-Z0-9 -]{3,12}$/i, "Enter a valid vehicle number"),
  vehicleType: z.enum(["car", "bike", "suv", "ev"]),
  durationHours: z.coerce.number().int().min(1).max(12),
});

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

// Get current user's bookings (admins can see all)
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const query = req.user.role === "admin" && req.query.all === "true" ? {} : { userId: req.user._id };
    const bookings = await Booking.find(query).sort({ createdAt: -1 }).lean();
    res.json({ bookings: bookings.map(serializeBooking) });
  } catch (err) {
    next(err);
  }
});

// Create a new booking atomically
router.post("/", requireAuth, async (req, res, next) => {
  try {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid booking data" });
    }
    const { slotId, vehicleType, durationHours } = parsed.data;
    const vehicleNumber = parsed.data.vehicleNumber.toUpperCase();

    // Atomic conditional update so two users can't double-book the same slot
    const reservedSlot = await Slot.findOneAndUpdate(
      { id: slotId, status: { $in: ["available", "ev"] } },
      { $set: { status: "reserved", vehicle: vehicleNumber } },
      { new: true },
    );

    if (!reservedSlot) {
      const exists = await Slot.findOne({ id: slotId }).lean();
      if (!exists) return res.status(404).json({ error: "Slot not found" });
      return res.status(409).json({ error: "Slot is no longer available" });
    }

    const rate = vehicleType === "bike" ? 20 : vehicleType === "ev" ? 60 : 40;
    const amount = rate * durationHours;
    const now = Date.now();

    const booking = await Booking.create({
      slotId,
      floor: reservedSlot.floor,
      vehicleNumber,
      vehicleType,
      durationHours,
      createdAt: now,
      expiresAt: now + durationHours * 3600_000,
      userId: req.user._id,
      userEmail: req.user.email,
      userName: req.user.name,
      amount,
      status: "active",
    });

    const [metrics] = await Promise.all([
      SystemState.findOneAndUpdate(
        { key: "metrics" },
        { $inc: { revenue: amount }, $set: { gateOpenUntil: now + 2500 } },
        { new: true, upsert: true },
      ).lean(),
      pushSensorEvent({
        kind: "RFID",
        slotId,
        message: `Booking confirmed for ${vehicleNumber} at ${slotId}`,
      }),
      pushSensorEvent({
        kind: "Gate",
        message: `Gate opened for ${vehicleNumber}`,
      }),
    ]);

    res.status(201).json({
      booking: serializeBooking(booking),
      revenue: metrics?.revenue ?? amount,
      gateOpen: true,
    });
  } catch (err) {
    next(err);
  }
});

// Cancel an active booking (owner or admin) and release its slot
router.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    const isOwner = String(booking.userId) === String(req.user._id);
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ error: "Not allowed to cancel this booking" });
    }
    if (booking.status !== "active") {
      return res.status(400).json({ error: `Booking is already ${booking.status}` });
    }

    booking.status = "cancelled";
    await booking.save();

    const slot = await Slot.findOne({ id: booking.slotId });
    if (slot) {
      slot.status = slot.isEV ? "ev" : "available";
      slot.vehicle = undefined;
      await slot.save();
    }

    await pushSensorEvent({
      kind: "Ultrasonic",
      slotId: booking.slotId,
      message: `Booking cancelled for ${booking.vehicleNumber} — ${booking.slotId} released`,
    });

    res.json({ booking: serializeBooking(booking), releasedSlotId: booking.slotId });
  } catch (err) {
    next(err);
  }
});

export default router;
