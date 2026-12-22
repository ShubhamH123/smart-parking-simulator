import mongoose from "mongoose";

const systemStateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "metrics" },
    energyKwh: { type: Number, required: true, default: 142.5 },
    revenue: { type: Number, required: true, default: 18420 },
    gateOpenUntil: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export const SystemState = mongoose.model("SystemState", systemStateSchema);
