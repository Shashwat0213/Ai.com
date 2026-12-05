import { Router } from "express";
import { webSearch } from "../services/search.js";
import { complete } from "../services/ai.js";
 
const router = Router();
 
router.post("/", async (req, res, next) => {
  try {
    const { query } = req.body;
    if (!query?.trim()) return res.status(400).json({ error: "Query required" });
    const search = await webSearch(query, 6);
    const reply = await complete([
      { role: "user", content: `Research question: ${query}\n\nSources:\n${search.results.map((r, i) => `[${i + 1}] ${r.title} — ${r.url}\n${r.snippet}`).join("\n\n")}\n\nWrite a concise, cited answer (use [n]). End with 3 key takeaways.` }
    ], { maxTokens: 900 });
    res.json({ reply, sources: search.results });
  } catch (err) { next(err); }
});
 
export default router;
