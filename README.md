# NOVA Personal AI
 
Voice-first PWA: chat, voice, live research, Gmail, Calendar, Drive, reminders, file analysis.
 
## 1. Install
npm install
cp .env.example .env
 
## 2. Add keys to .env
GROQ_API_KEY        console.groq.com → API Keys (free tier)
TAVILY_API_KEY      app.tavily.com → API Keys (free tier)
ELEVENLABS_API_KEY  elevenlabs.io → Profile → API Keys
ELEVENLABS_VOICE_ID elevenlabs.io → Voices → copy Voice ID
SESSION_SECRET      any 40+ character random string
 
## 3. Run locally
npm run dev
Open http://localhost:3000
Check http://localhost:3000/api/health; every connector should show true.
 
## 4. Google Workspace
1. console.cloud.google.com → New project "NOVA"
2. APIs & Services → Library → enable Gmail API, Google Calendar API, Google Drive API
3. OAuth consent screen → External → add your Gmail as a Test user
4. Credentials → Create OAuth client ID → Web application
   Authorized redirect URIs:
   http://localhost:3000/api/google/callback
   https://YOUR-DOMAIN.vercel.app/api/google/callback
5. Copy Client ID and Secret into .env
6. In NOVA: Settings → Google Workspace → Connect
 
## 5. Deploy to Vercel
npm i -g vercel
vercel
Add every .env variable in Vercel → Project → Settings → Environment Variables.
Set APP_ORIGIN and GOOGLE_REDIRECT_URI to your production URL, NODE_ENV=production.
vercel --prod
 
## 6. Install on Android
Open the production URL in Chrome → Install button in NOVA, or menu → Add to Home screen.
How the pieces connect

Request flow
User taps the orb or types. voice.js turns speech into text.
app.js first checks local intents (reminders, time, date). These work offline and instantly.
Anything else goes to POST /api/chat with the last 12 messages.
ai.js asks Groq. If the model needs live data, it returns a tool call such as {"tool":"search","query":"..."}.
Read-only tools (search, Gmail list, Calendar list, Drive search) run on the server, then the model writes the final answer with [n] citations.
Write actions (send email, create event) come back as pendingAction. The app shows a confirm dialog; only after Confirm does POST /api/google/action run.
The reply is rendered, and voice.js speaks it through ElevenLabs. If ElevenLabs fails or is out of credits, the browser voice takes over.
If the server is down or the phone is offline, localReply() answers basic commands so the app never goes blank.

Adding a new connector
Example: adding Notion or WhatsApp later follows the same 4 steps.
Create server/services/notion.js with the API calls.
Add a tool line to SYSTEM_PROMPT in ai.js, for example {"tool":"notion_search","query":"..."}.
Handle that tool in server/routes/chat.js next to drive_search.
Add the key to .env.example and the /api/health check.

No frontend change is needed unless you want a new module card.
Security checklist

Two upgrades before sharing the app with other people: move Google tokens from the cookie to an encrypted database table (Supabase) keyed by user ID, and add login (Supabase Auth with Google sign-in). For a single personal user, the cookie setup is fine.
Known limits of this version
Wake word: no always-on "Hey NOVA". Tap the orb to talk. Browsers stop the mic when the screen is off.
Reminders: fire while the app is open or recently in the background. Guaranteed delivery with the phone locked needs Web Push plus a scheduler (Supabase cron or Upstash QStash), which is the next upgrade.
Speech input: Chrome on Android supports it well; Firefox does not support the speech recognition API.
Image analysis: images are accepted but not read yet. Add a vision model (Groq vision model or Gemini) in files.js to enable it.
ElevenLabs free tier: limited monthly characters. Replies are capped at 1,200 characters per request to save credits.
Rate limiter: in-memory, so it resets on each Vercel cold start. Use Upstash Redis for a strict limit.

Testing checklist

Next steps
Create the folder structure above and paste each file. Make the two icons (192px and 512px).
Get the Groq and Tavily keys first. Chat and research work with only these two.
Run npm install and npm run dev, then check /api/health.
Add the ElevenLabs key and voice ID, and test a spoken reply.
Set up Google Cloud OAuth and connect your account.
Deploy with vercel --prod, update the redirect URI to the live domain, and install the PWA on your phone.
Phase 2: Supabase login and token storage, Web Push reminders, image analysis.
