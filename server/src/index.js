import "dotenv/config";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { connectDB } from "./config/db.js";
import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import bookingRoutes from "./routes/bookings.js";
import iotRoutes from "./routes/iot.js";
import parkingRoutes from "./routes/parking.js";

const isServerless = Boolean(process.env.VERCEL);
const isHosted = Boolean(process.env.VERCEL || process.env.RENDER || process.env.NODE_ENV === "production");

if (!process.env.JWT_SECRET && !isHosted) {
  console.error("Missing JWT_SECRET in server/.env");
  process.exit(1);
}

const app = express();
const port = Number(process.env.PORT || 5000);

// Trust Vercel / reverse-proxy headers so rate limiting uses real client IPs
app.set("trust proxy", 1);

// Standard HTTP security headers
app.use(helmet());

// Safe CORS allowlist (supports comma-separated origins, strips trailing slashes, never uses "*")
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter((o) => o && o !== "*");

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / non-browser requests (no Origin header) and allowlisted frontends
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  }),
);

// Limit JSON request payload size
app.use(express.json({ limit: "100kb" }));

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many auth attempts. Please try again in 15 minutes." },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 180,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests. Please slow down." },
});

app.use("/api", apiLimiter);

// Health check works even while env/DB are still being configured
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: Date.now(),
    configured: {
      mongodb: Boolean(process.env.MONGODB_URI || !isHosted),
      jwt: Boolean(process.env.JWT_SECRET),
    },
  });
});

// Ensure required config and DB connection before API route handlers run
app.use("/api", async (_req, res, next) => {
  if (!process.env.JWT_SECRET) {
    console.error("Missing JWT_SECRET environment variable");
    return res.status(503).json({ error: "Server authentication is not configured yet." });
  }
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("Database connection error:", err.message);
    return res.status(503).json({ error: "Database temporarily unavailable. Please try again." });
  }
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/signup", authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/parking", parkingRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/iot", iotRoutes);
app.use("/api/admin", adminRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

if (!isServerless) {
  if (isHosted) {
    // Bind immediately on hosted platforms (e.g. Render) so /api/health passes while DB warms up
    app.listen(port, "0.0.0.0", () => {
      console.log(`SmartPark API listening on port ${port}`);
    });
    if (process.env.MONGODB_URI) {
      connectDB().catch((err) => {
        console.error("Initial MongoDB connection failed (will retry on request):", err.message);
      });
    }
  } else {
    connectDB()
      .then(() => {
        app.listen(port, () => {
          console.log(`SmartPark API listening on http://localhost:${port}`);
        });
      })
      .catch((err) => {
        console.error("Failed to connect to MongoDB:", err.message);
        process.exit(1);
      });
  }
}

export default app;
