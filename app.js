const API_BASE = "https://YOUR-RENDER-SERVICE.onrender.com";
const $ = (id) => document.getElementById(id);
const messagesEl = $("messages"), welcomeEl = $("welcome"), input = $("messageInput");
let chats = JSON.parse(localStorage.getItem("deepseek_chats") || "[]");
let current = { id: Date.now(), title: "New chat", messages: [] };
let busy = false;

function saveChats() {
  const all = chats.filter(c => c.id !== current.id);
  if (current.messages.length) all.unshift(current);
  chats = all.slice(0, 30);
  localStorage.setItem("deepseek_chats", JSON.stringify(chats));
  renderHistory();
}
function renderHistory() {
  $("historyList").innerHTML = "";
  chats.forEach(chat => {
    const b = document.createElement("button");
    b.className = "history-item"; b.textContent = chat.title || "Chat";
    b.onclick = () => { current = structuredClone(chat); renderMessages(); closeMenu(); };
    $("historyList").appendChild(b);
  });
}
function addMessage(role, content) {
  current.messages.push({ role, content });
  const row = document.createElement("div");
  row.className = `message ${role}`;
  const avatar = document.createElement("div"); avatar.className = "avatar";
  avatar.textContent = role === "user" ? "YOU" : "DS";
  const bubble = document.createElement("div"); bubble.className = "bubble";
  bubble.textContent = content;
  row.append(avatar, bubble); messagesEl.appendChild(row);
  welcomeEl.classList.add("hidden");
  $("chatScroll").scrollTop = $("chatScroll").scrollHeight;
}
function renderMessages() {
  messagesEl.innerHTML = "";
  if (!current.messages.length) welcomeEl.classList.remove("hidden");
  else { welcomeEl.classList.add("hidden"); current.messages.forEach(m => addMessage(m.role, m.content)); }
}
function setBusy(value) {
  busy = value; $("sendBtn").disabled = value;
  $("typing").classList.toggle("hidden", !value);
}
async function sendMessage(text) {
  const content = text.trim();
  if (!content || busy) return;
  input.value = ""; resizeInput();
  if (!current.messages.length) current.title = content.slice(0, 42);
  addMessage("user", content); saveChats(); setBusy(true);
  try {
    const response = await fetch(`${API_BASE}/api/chat`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: current.messages,
        systemPrompt: "You are DeepSeek V4 Pro, a helpful, accurate, thoughtful AI assistant. Answer clearly and adapt to the user's language. If uncertain, say so."
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Backend error (${response.status})`);
    addMessage("assistant", data.reply);
    saveChats();
  } catch (err) {
    addMessage("assistant", `Connection error: ${err.message}\n\nCheck that the Render backend is deployed, API settings are configured, and API_BASE in public/app.js points to your backend.`);
    saveChats();
  } finally { setBusy(false); input.focus(); }
}
function resizeInput() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; }
function newChat() { saveChats(); current = { id: Date.now(), title: "New chat", messages: [] }; renderMessages(); input.focus(); closeMenu(); }
function closeMenu() { $("sidebar").classList.remove("open"); $("scrim").classList.remove("show"); }
$("chatForm").addEventListener("submit", e => { e.preventDefault(); sendMessage(input.value); });
input.addEventListener("input", resizeInput);
input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("chatForm").requestSubmit(); } });
$("newChat").onclick = newChat;
$("clearBtn").onclick = () => { current.messages = []; current.title = "New chat"; renderMessages(); saveChats(); };
$("themeBtn").onclick = () => { document.body.classList.toggle("light"); localStorage.setItem("deepseek_theme", document.body.classList.contains("light") ? "light" : "dark"); };
$("menuBtn").onclick = () => { $("sidebar").classList.add("open"); $("scrim").classList.add("show"); };
$("closeSidebar").onclick = closeMenu; $("scrim").onclick = closeMenu;
$("historyJump").onclick = () => $("historyList").scrollIntoView({ behavior: "smooth" });
document.querySelectorAll(".suggestion").forEach(b => b.addEventListener("click", () => sendMessage(b.dataset.prompt)));
if (localStorage.getItem("deepseek_theme") === "light") document.body.classList.add("light");
renderHistory(); renderMessages();
