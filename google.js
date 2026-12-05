import { Router } from "express";
import { authUrl, exchangeCode, gmail, calendar } from "../services/google.js";
 
const router = Router();
const COOKIE = "nova_google";
 
// Frontend (GitHub Pages) and server (Render) are on different domains,
// so the cookie must be cross-site: secure + sameSite none.
const cookieOpts = {
  httpOnly: true,
  secure: true,
  sameSite: "none",
  signed: true,
  maxAge: 30 * 86_400_000
};
 
// Where to send the user after Google login.
// APP_URL must include the repo path, e.g. https://shashwat0213.github.io/REPO-NAME
function appUrl() {
  return (process.env.APP_URL || process.env.APP_ORIGIN || "").replace(/\/$/, "");
}
 
export function getTokens(req) {
  const raw = req.signedCookies?.[COOKIE];
  if (!raw) return null;
  try { return JSON.parse(raw).tokens; } catch { return null; }
}
 
router.get("/auth", (_req, res) => res.redirect(authUrl()));
 
router.get("/callback", async (req, res, next) => {
  try {
    if (!req.query.code) return res.status(400).json({ error: "Missing code" });
    const { tokens, email } = await exchangeCode(req.query.code);
    res.cookie(COOKIE, JSON.stringify({ tokens, email }), cookieOpts);
    res.redirect(`${appUrl()}/?google=connected`);
  } catch (err) { next(err); }
});
 
router.get("/status", (req, res) => {
  const raw = req.signedCookies?.[COOKIE];
  if (!raw) return res.json({ connected: false });
  try { return res.json({ connected: true, email: JSON.parse(raw).email }); }
  catch { return res.json({ connected: false }); }
});
 
router.post("/disconnect", (_req, res) => {
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  res.json({ ok: true });
});
 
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
Render environment variables
Render → your service → Environment mein yeh set karo (baaki keys .env.example jaise hi):

Google Cloud Console → Credentials → OAuth client → Authorized redirect URIs mein bhi wahi GOOGLE_REDIRECT_URI add karo.
Repo layout for GitHub Pages
GitHub Pages sirf repo root ya /docs serve karta hai. Do options:
Option A (recommended): public folder ka naam badal kar docs karo. Settings → Pages → Source: Deploy from branch → main → /docs. Server code server/ mein root par hi rahega; Render usse chalayega.
Option B: public/ ki saari files repo root mein move karo, Pages source / (root) rakho.
