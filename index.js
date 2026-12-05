import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";
 
import { rateLimit } from "./middleware/rateLimit.js";
import chatRoutes from "./routes/chat.js";
import voiceRoutes from "./routes/voice.js";
import researchRoutes from "./routes/research.js";
import fileRoutes from "./routes/files.js";
import googleRoutes from "./routes/google.js";
 
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
 
app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.APP_ORIGIN || true, credentials: true }));
app.use(cookieParser(process.env.SESSION_SECRET));
app.use(express.json({ limit: "2mb" }));
app.use("/api", rateLimit({ windowMs: 60_000, max: 60 }));
 
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    ai: Boolean(process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY),
    voice: Boolean(process.env.ELEVENLABS_API_KEY),
    search: Boolean(process.env.TAVILY_API_KEY),
    google: Boolean(process.env.GOOGLE_CLIENT_ID)
  });
});
 
app.use("/api/chat", chatRoutes);
app.use("/api/voice", voiceRoutes);
app.use("/api/research", researchRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/google", googleRoutes);
 
// Serve the PWA from the same server in local dev / single-host deploys
app.use(express.static(path.join(__dirname, "..", "public")));
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "..", "public", "index.html")));
 
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Server error" });
});
 
const PORT = process.env.PORT || 3000;
if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`NOVA server on http://localhost:${PORT}`));
}
 
export default app;
