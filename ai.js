const SYSTEM_PROMPT = `You are NOVA, a warm, precise personal AI assistant.
Reply in the same language the user uses (Hindi, Hinglish or English). Keep answers short for voice: 1-4 sentences unless the user asks for detail.
You can call tools by returning ONLY a JSON object on the first line when needed:
{"tool":"search","query":"..."} for live web information,
{"tool":"gmail_list","query":"is:unread"} to read email,
{"tool":"gmail_send","to":"...","subject":"...","body":"..."} to send email (always needs user confirmation),
{"tool":"calendar_list","days":2} to read events,
{"tool":"calendar_create","title":"...","start":"ISO","end":"ISO"} to create events (needs confirmation),
{"tool":"drive_search","query":"..."} to find files.
If no tool is needed, answer directly in plain text. Never invent facts; if unsure, say so.`;
 
const PROVIDERS = [
  {
    name: "groq",
    key: () => process.env.GROQ_API_KEY,
    url: "https://api.groq.com/openai/v1/chat/completions",
    model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile"
  },
  {
    name: "openai-compatible",
    key: () => process.env.OPENAI_API_KEY,
    url: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1/chat/completions",
    model: process.env.OPENAI_MODEL || "gpt-4o-mini"
  }
];
 
export async function complete(messages, { temperature = 0.4, maxTokens = 700 } = {}) {
  let lastError = new Error("No AI provider configured. Set GROQ_API_KEY in .env");
 
  for (const p of PROVIDERS) {
    const key = p.key();
    if (!key) continue;
    try {
      const res = await fetch(p.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: p.model,
          temperature,
          max_tokens: maxTokens,
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages]
        })
      });
      if (!res.ok) throw new Error(`${p.name} ${res.status}: ${await res.text()}`);
      const data = await res.json();
      return data.choices[0].message.content.trim();
    } catch (err) {
      lastError = err;
      console.warn(`[ai] ${p.name} failed, trying next:`, err.message);
    }
  }
  throw lastError;
}
 
export function parseToolCall(text) {
  const first = text.split("\n")[0].trim();
  if (!first.startsWith("{")) return null;
  try {
    const obj = JSON.parse(first);
    return obj.tool ? obj : null;
  } catch {
    return null;
  }
}
