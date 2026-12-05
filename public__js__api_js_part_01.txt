import { CONFIG } from "./config.js";
 
async function request(path, options = {}) {
  const res = await fetch(`${CONFIG.API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    credentials: "include",
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }
  return res;
}
 
export const api = {
  async chat({ message, history, language, googleConnected }) {
    const res = await request("/api/chat", {
      method: "POST",
      body: JSON.stringify({ message, history, language, googleConnected })
    });
    return res.json();
  },
 
  async research(query) {
    const res = await request("/api/research", { method: "POST", body: JSON.stringify({ query }) });
    return res.json();
  },
 
  async speak(text, language) {
    const res = await request("/api/voice/speak", {
      method: "POST",
      body: JSON.stringify({ text, language })
    });
    return res.blob();
  },
 
  async analyseFiles(files, prompt) {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    form.append("prompt", prompt || "Summarise these files.");
    const res = await fetch(`${CONFIG.API_BASE}/api/files/analyse`, {
      method: "POST", body: form, credentials: "include"
    });
    if (!res.ok) throw new Error("File analysis failed");
    return res.json();
  },
 
  googleAuthUrl() {
    return `${CONFIG.API_BASE}/api/google/auth`;
  },
 
  async googleStatus() {
    const res = await request("/api/google/status");
    return res.json();
  },
 
  async googleAction(action, payload) {
    const res = await request("/api/google/action", {
      method: "POST",
      body: JSON.stringify({ action, payload })
    });
    return res.json();
  },
 
  async health() {
    try {
      const res = await request("/api/health");
      return res.json();
    } catch {
      return { ok: false };
    }
  }
};
