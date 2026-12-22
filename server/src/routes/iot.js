import { Router } from "express";
import { z } from "zod";
import { SensorEvent } from "../models/SensorEvent.js";
import { SystemState } from "../models/SystemState.js";
import { requireAuth } from "../middleware/auth.js";
import { pushSensorEvent } from "../utils/seed.js";

const router = Router();

const gateSchema = z.object({
  plate: z.string().trim().min(2).max(20).default("KA01-DEMO"),
});

router.get("/sensors", requireAuth, async (_req, res, next) => {
  try {
    const events = await SensorEvent.find().sort({ ts: -1 }).limit(30).lean();
    res.json({
      sensorLog: events.map((e) => ({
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

router.post("/gate/open", requireAuth, async (req, res, next) => {
  try {
    const parsed = gateSchema.safeParse(req.body ?? {});
    const plate = parsed.success ? parsed.data.plate.toUpperCase() : "KA01-DEMO";
    const openUntil = Date.now() + 2500;
    await SystemState.findOneAndUpdate(
      { key: "metrics" },
      { $set: { gateOpenUntil: openUntil } },
      { upsert: true },
    );
    const evt = await pushSensorEvent({
      kind: "Gate",
      message: `Gate opened for ${plate}`,
    });
    res.json({
      gateOpen: true,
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

export default router;
