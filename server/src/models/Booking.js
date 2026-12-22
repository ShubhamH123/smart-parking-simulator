import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    slotId: { type: String, required: true, index: true },
    floor: { type: Number, required: true },
    vehicleNumber: { type: String, required: true, uppercase: true, trim: true },
    vehicleType: { type: String, enum: ["car", "bike", "suv", "ev"], required: true },
    durationHours: { type: Number, required: true, min: 1, max: 12 },
    createdAt: { type: Number, required: true, default: () => Date.now() },
    expiresAt: { type: Number, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true, index: true },
    userName: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["active", "completed", "cancelled"], default: "active" },
  },
  { versionKey: false },
);

export const Booking = mongoose.model("Booking", bookingSchema);
