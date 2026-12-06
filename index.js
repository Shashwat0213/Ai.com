import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import "dotenv/config";

import { rateLimit } from "./middleware/rateLimit.js";
import chatRoutes from "./routes/chat.js";
import voiceRoutes from "./routes/voice.js";
import researchRoutes from "./routes/research.js";
import fileRoutes from "./routes/files.js";
import googleRoutes from "./routes/google.js";

const app = express();

const allowed = (process.env.APP_ORIGIN || "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(cors({
  origin(origin, cb) {
    if (!origin || allowed.length === 0 || allowed.includes(origin)) {
      return cb(null, true);
    }
    return cb(new Error(`CORS blocked for ${origin}`));
  },
  credentials: true
}));

app.use(cookieParser(process.env.SESSION_SECRET || "dev-only-secret"));
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => {
  res.json({ name: "NOVA API", ok: true, health: "/api/health" });
});

app.use("/api", rateLimit({ windowMs: 60_000, max: 60 }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    ai: Boolean(process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY),
    voice: Boolean(process.env.ELEVENLABS_API_KEY),
    search: Boolean(process.env.TAVILY_API_KEY),
    google: Boolean(process.env.GOOGLE_CLIENT_ID),
    allowedOrigins: allowed
  });
});

app.use("/api/chat", chatRoutes);
app.use("/api/voice", voiceRoutes);
app.use("/api/research", researchRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/google", googleRoutes);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`NOVA API running on port ${PORT}`)); 