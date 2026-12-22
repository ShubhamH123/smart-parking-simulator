import mongoose from "mongoose";
import { seedParkingData } from "../utils/seed.js";

export async function connectDB() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_parking";
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  await seedParkingData();
}
