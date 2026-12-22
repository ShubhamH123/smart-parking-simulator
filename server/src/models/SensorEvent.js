import mongoose from "mongoose";

const sensorEventSchema = new mongoose.Schema(
  {
    ts: { type: Number, required: true, default: () => Date.now(), index: true },
    kind: { type: String, enum: ["IR", "Ultrasonic", "RFID", "Gate"], required: true },
    slotId: { type: String, default: undefined },
    message: { type: String, required: true },
  },
  { versionKey: false },
);

export const SensorEvent = mongoose.model("SensorEvent", sensorEventSchema);
