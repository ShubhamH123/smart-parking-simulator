import mongoose from "mongoose";
import { seedParkingData } from "../utils/seed.js";

// Cache the connection promise across warm serverless invocations (e.g. Vercel Functions)
const globalCache = globalThis.__smartParkMongo ?? { conn: null, promise: null, seeded: false };
globalThis.__smartParkMongo = globalCache;

export async function connectDB() {
  const isHosted = Boolean(process.env.VERCEL || process.env.RENDER || process.env.NODE_ENV === "production");
  const uri = process.env.MONGODB_URI || (isHosted ? "" : "mongodb://127.0.0.1:27017/smart_parking");
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not set");
  }

  if (mongoose.connection.readyState === 1 && globalCache.conn) {
    if (!globalCache.seeded) {
      await seedParkingData();
      globalCache.seeded = true;
    }
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    // Pool & timeout tuning for a small serverless Express API backed by Atlas M0 (500 conn cap):
    // - maxPoolSize: 5 keeps per-instance memory/connections low across warm Lambdas
    // - minPoolSize: 0 avoids holding idle connections when traffic drops
    // - maxIdleTimeMS: 10s frees unused sockets quickly
    // - connect/socket/selection timeouts fail fast instead of hanging requests
    globalCache.promise = mongoose
      .connect(uri, {
        maxPoolSize: 5,
        minPoolSize: 0,
        maxIdleTimeMS: 10_000,
        connectTimeoutMS: 10_000,
        socketTimeoutMS: 30_000,
        serverSelectionTimeoutMS: 5_000,
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        globalCache.conn = conn;
        return conn;
      })
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  const conn = await globalCache.promise;
  if (!globalCache.seeded) {
    await seedParkingData();
    globalCache.seeded = true;
  }
  return conn;
}
