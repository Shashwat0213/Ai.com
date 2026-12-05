import { Router } from "express";
import { authUrl, exchangeCode, gmail, calendar } from "../services/google.js";
 
const router = Router();
const COOKIE = "nova_google";
const cookieOpts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", signed: true, maxAge: 30 * 86_400_000 };
 
export function getTokens(req) {
  const raw = req.signedCookies?.[COOKIE];
  if (!raw) return null;
  try { return JSON.parse(raw).tokens; } catch { return null; }
}
 
router.get("/auth", (_req, res) => res.redirect(authUrl()));
 
router.get("/callback", async (req, res, next) => {
  try {
    const { tokens, email } = await exchangeCode(req.query.code);
    res.cookie(COOKIE, JSON.stringify({ tokens, email }), cookieOpts);
    res.redirect(`${process.env.APP_ORIGIN || ""}/?google=connected`);
  } catch (err) { next(err); }
});
 
router.get("/status", (req, res) => {
  const raw = req.signedCookies?.[COOKIE];
  if (!raw) return res.json({ connected: false });
  try { return res.json({ connected: true, email: JSON.parse(raw).email }); }
  catch { return res.json({ connected: false }); }
});
 
router.post("/disconnect", (_req, res) => { res.clearCookie(COOKIE); res.json({ ok: true }); });
 
router.post("/action", async (req, res, next) => {
  try {
    const tokens = getTokens(req);
    if (!tokens) return res.status(401).json({ error: "Google not connected" });
    const { action, payload } = req.body;
    let message;
    if (action === "gmail_send") message = await gmail.send(tokens, payload);
    else if (action === "calendar_create") message = await calendar.create(tokens, payload);
    else if (action === "calendar_delete") message = await calendar.remove(tokens, payload);
    else return res.status(400).json({ error: "Unknown action" });
    res.json({ message });
  } catch (err) { next(err); }
});
 
export default router;
