import { Router } from "express";
import { textToSpeech } from "../services/elevenlabs.js";
 
const router = Router();
 
router.post("/speak", async (req, res, next) => {
  try {
    const { text, language } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: "Text required" });
    const audio = await textToSpeech(text.slice(0, 1200), language);
    res.set({ "Content-Type": "audio/mpeg", "Cache-Control": "no-store" });
    res.send(audio);
  } catch (err) { next(err); }
});
 
export default router;
