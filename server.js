import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 10000;
const API_KEY = process.env.API_KEY;
const API_BASE_URL = (process.env.API_BASE_URL || "").replace(/\/+$/, "");
const MODEL_ID = process.env.MODEL_ID || "free/deepseek-v4-pro-0813";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "*")
  .split(",").map(v => v.trim()).filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || ALLOWED_ORIGINS.includes("*") || ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin not allowed by CORS"));
  }
}));
app.use(express.json({ limit: "1mb" }));

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a minute and try again." }
});

app.get("/", (_req, res) => {
  res.json({
    status: "online",
    service: "DeepSeek V4 Pro AI Backend",
    configured: Boolean(API_KEY && API_BASE_URL),
    model: MODEL_ID
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", configured: Boolean(API_KEY && API_BASE_URL), model: MODEL_ID });
});

app.post("/api/chat", chatLimiter, async (req, res) => {
  try {
    if (!API_KEY) return res.status(503).json({ error: "API_KEY is not configured on the backend." });
    if (!API_BASE_URL) return res.status(503).json({ error: "API_BASE_URL is not configured on the backend." });

    const { messages, systemPrompt } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Send a non-empty messages array." });
    }

    const safeMessages = messages.slice(-30).map((item) => {
      if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
        throw new Error("Invalid message format.");
      }
      return { role: item.role, content: item.content.slice(0, 12000) };
    });

    const outgoing = [];
    if (typeof systemPrompt === "string" && systemPrompt.trim()) {
      outgoing.push({ role: "system", content: systemPrompt.slice(0, 3000) });
    }
    outgoing.push(...safeMessages);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000);
    let upstream;
    try {
      upstream = await fetch(`${API_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: MODEL_ID,
          messages: outgoing,
          temperature: 0.7,
          stream: false
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = data?.error?.message || data?.message || `Provider returned HTTP ${upstream.status}`;
      return res.status(502).json({ error: `AI provider error: ${detail}` });
    }

    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({ error: "The provider returned an empty or unsupported response." });
    }

    res.json({
      reply,
      model: data?.model || MODEL_ID,
      usage: data?.usage || null
    });
  } catch (error) {
    const message = error.name === "AbortError"
      ? "The AI provider took too long to respond. Please try again."
      : error.message || "Unexpected backend error.";
    res.status(500).json({ error: message });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DeepSeek AI backend listening on port ${PORT}`);
});
