import { Slot } from "../models/Slot.js";
import { SystemState } from "../models/SystemState.js";
import { SensorEvent } from "../models/SensorEvent.js";

export const FLOORS = 3;
export const ROWS = ["A", "B", "C", "D"];
export const PER_ROW = 8;

export function randomPlate() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const l = () => letters[Math.floor(Math.random() * letters.length)];
  const n = () => Math.floor(Math.random() * 10);
  return `${l()}${l()}${n()}${n()} ${l()}${l()}${n()}${n()}${n()}`;
}

export async function seedParkingData() {
  const slotCount = await Slot.countDocuments();
  if (slotCount === 0) {
    const slots = [];
    for (let f = 1; f <= FLOORS; f++) {
      for (const r of ROWS) {
        for (let i = 1; i <= PER_ROW; i++) {
          const id = `F${f}-${r}${String(i).padStart(2, "0")}`;
          const isEV = r === "D" && i <= 2;
          const rand = Math.random();
          const status = isEV
            ? "ev"
            : rand < 0.55
              ? "available"
              : rand < 0.85
                ? "occupied"
                : "reserved";
          slots.push({
            id,
            floor: f,
            row: r,
            index: i,
            status,
            isEV,
            vehicle: status === "occupied" ? randomPlate() : undefined,
          });
        }
      }
    }
    await Slot.insertMany(slots);
    console.log(`Seeded ${slots.length} parking slots.`);
  }

  const metrics = await SystemState.findOne({ key: "metrics" });
  if (!metrics) {
    await SystemState.create({
      key: "metrics",
      energyKwh: 142.5,
      revenue: 18420,
      gateOpenUntil: 0,
    });
    console.log("Seeded initial system metrics.");
  }

  const evtCount = await SensorEvent.countDocuments();
  if (evtCount === 0) {
    await SensorEvent.create({
      ts: Date.now(),
      kind: "Gate",
      message: "SmartPark backend connected and sensors armed",
    });
  }
}

export async function pushSensorEvent({ kind, slotId, message }) {
  const evt = await SensorEvent.create({
    ts: Date.now(),
    kind,
    slotId,
    message,
  });
  // Keep collection bounded to latest 200 events for simulator cleanliness
  const total = await SensorEvent.countDocuments();
  if (total > 200) {
    const old = await SensorEvent.find()
      .sort({ ts: -1 })
      .skip(200)
      .select("_id")
      .lean();
    if (old.length > 0) {
      await SensorEvent.deleteMany({ _id: { $in: old.map((o) => o._id) } });
    }
  }
  return evt;
}
