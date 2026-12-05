import { Router } from "express";
import { complete, parseToolCall } from "../services/ai.js";
import { webSearch } from "../services/search.js";
import { gmail, calendar, drive } from "../services/google.js";
import { getTokens } from "./google.js";
 
const router = Router();
 
router.post("/", async (req, res, next) => {
  try {
    const { message, history = [], language = "hi-IN", googleConnected = false } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: "Message required" });
 
    const messages = [...history.slice(-12), { role: "user", content: message }];
    messages.unshift({ role: "system", content: `User language preference: ${language}. Google Workspace connected: ${googleConnected}. Current time: ${new Date().toISOString()}` });
 
    const first = await complete(messages);
    const tool = parseToolCall(first);
    if (!tool) return res.json({ reply: first });
 
    const tokens = getTokens(req);
    const needsGoogle = tool.tool.startsWith("gmail") || tool.tool.startsWith("calendar") || tool.tool.startsWith("drive");
    if (needsGoogle && !tokens) {
      return res.json({ reply: "Is kaam ke liye Google Workspace connect karna hoga. Settings → Google Workspace → Connect." });
    }
 
    // Actions that change data: ask the user first
    if (tool.tool === "gmail_send") {
      return res.json({
        reply: `Email bhejne ke liye confirmation chahiye: ${tool.to}`,
        pendingAction: { type: "gmail_send", title: "Send this email?", summary: `To: ${tool.to}\nSubject: ${tool.subject}\n\n${tool.body}`, payload: tool }
      });
    }
    if (tool.tool === "calendar_create") {
      return res.json({
        reply: `Calendar event create karne ke liye confirmation chahiye: ${tool.title}`,
        pendingAction: { type: "calendar_create", title: "Create this event?", summary: `${tool.title}\n${tool.start} → ${tool.end}`, payload: tool }
      });
    }
 
    // Read-only tools: run, then let the model phrase the answer
    let toolResult, sources = [];
    if (tool.tool === "search") { const s = await webSearch(tool.query); toolResult = s; sources = s.results; }
    if (tool.tool === "gmail_list") toolResult = await gmail.list(tokens, tool.query || "is:unread");
    if (tool.tool === "calendar_list") toolResult = await calendar.list(tokens, tool.days || 2);
    if (tool.tool === "drive_search") toolResult = await drive.search(tokens, tool.query || "");
 
    const final = await complete([
      ...messages,
      { role: "assistant", content: first },
      { role: "user", content: `Tool result (JSON):\n${JSON.stringify(toolResult).slice(0, 6000)}\n\nNow answer the user's request in plain text. Cite sources as [1], [2] if search results were used.` }
    ]);
 
    res.json({ reply: final, sources });
  } catch (err) { next(err); }
});
 
export default router;
