# DeepSeek V4 Pro AI — Website + Render backend

A responsive chat website with a Node/Express backend. The browser calls your Render backend; the backend calls the model provider. The API key is never sent to the browser.

## Important: confirm your API provider
The screenshot's model label looks like `free/deepseek-v4-pro-0813`, but a model name in a model directory does not guarantee that the provider offers an API for it. This project uses the common OpenAI-compatible Chat Completions format. Your provider must supply:
- an API key,
- an OpenAI-compatible API base URL,
- the exact model ID for DeepSeek V4 Pro.

Set `API_BASE_URL` to the provider's base URL (for example, a URL ending in `/v1`, not `/chat/completions`). Set `MODEL_ID` to the exact identifier from that provider's API documentation.

## 1. Deploy backend to Render
1. Upload this project to a new GitHub repository.
2. In Render, create **New > Web Service** and connect the repository.
3. Runtime: Node. Build command: `npm install`. Start command: `npm start`.
4. Add these Environment Variables in Render:
   - `API_KEY` = your provider API key
   - `API_BASE_URL` = provider's OpenAI-compatible base URL
   - `MODEL_ID` = exact DeepSeek V4 Pro API model ID
   - `ALLOWED_ORIGINS` = your GitHub Pages URL, e.g. `https://YOUR-USERNAME.github.io`
5. Deploy. Open `https://YOUR-SERVICE.onrender.com/api/health`. It should show `status: ok` and `configured: true`.

Do not commit `.env`, paste keys into GitHub, or share API keys in chat.

## 2. Deploy frontend to GitHub Pages
1. In `public/app.js`, replace `https://YOUR-RENDER-SERVICE.onrender.com` with your actual Render service URL (no trailing slash).
2. Publish the contents of the `public` folder using GitHub Pages. Keep `index.html`, `style.css`, and `app.js` together in the published folder.
3. In Render, set `ALLOWED_ORIGINS` to the exact origin shown in the browser address bar, then redeploy.

## 3. Run locally
```bash
npm install
cp .env.example .env
# Edit .env with your provider values
npm start
```
Open `http://localhost:10000`. For local use, temporarily set `API_BASE_URL` in `public/app.js` to `http://localhost:10000`.

## Included
- Responsive desktop/mobile chat UI
- New chat, local chat history, light/dark theme
- Backend-only API key
- API error handling, health endpoint, request rate limiting
- 90-second upstream timeout

## Notes
- Chat history is stored in the current browser's localStorage; it is not synced across devices.
- This starter sends non-streaming chat completions. It expects `choices[0].message.content`.
- Provider pricing, free-tier limits, and model availability are controlled by the provider, not this website.
