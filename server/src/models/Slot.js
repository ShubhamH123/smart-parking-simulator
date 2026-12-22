import mongoose from "mongoose";

const slotSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true }, // e.g. "F1-A01"
    floor: { type: Number, required: true, min: 1, max: 3 },
    row: { type: String, required: true, enum: ["A", "B", "C", "D"] },
    index: { type: Number, required: true, min: 1, max: 8 },
    status: {
      type: String,
      required: true,
      enum: ["available", "occupied", "reserved", "ev"],
      default: "available",
    },
    vehicle: { type: String, default: undefined },
    isEV: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Slot = mongoose.model("Slot", slotSchema);
