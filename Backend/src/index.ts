import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import config from "./config";
import database from "./config/database";
import { startBackgroundJobs } from "./jobs/background.jobs";

// Import routes
import authRoutes from "./routes/auth.routes";
import ingestRoutes from "./routes/ingest.routes";
import searchRoutes from "./routes/search.routes";
import ragRoutes from "./routes/rag.routes";
import debugRoutes from "./routes/debug.routes";

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration - Allow all origins
app.use(
  cors({
    origin: "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Health check endpoint
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/ingest", ingestRoutes);
app.use("/api/synapses", searchRoutes);
app.use("/api/ask", ragRoutes);
app.use("/api/debug", debugRoutes);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found" });
});

// Global error handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Global error:", err);

  // Multer errors
  if (err.code === "LIMIT_FILE_SIZE") {
    res.status(400).json({ error: "File size too large. Maximum is 10MB" });
    return;
  }

  if (err.message === "Only image files are allowed") {
    res.status(400).json({ error: err.message });
    return;
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    res.status(401).json({ error: "Invalid token" });
    return;
  }

  if (err.name === "TokenExpiredError") {
    res.status(401).json({ error: "Token expired" });
    return;
  }

  // Default error
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// Start server
const PORT = config.port;

async function startServer() {
  try {
    // Connect to MongoDB
    await database.connect();
    console.log("✓ MongoDB connected");

    // Start background jobs
    startBackgroundJobs();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`✓ Server running on port ${PORT}`);
      console.log(`✓ Environment: ${config.nodeEnv}`);
      console.log(`✓ Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\nShutting down gracefully...");
  await database.disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\nShutting down gracefully...");
  await database.disconnect();
  process.exit(0);
});

// Start the server
startServer();

export default app;
