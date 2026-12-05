export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];
 
export function escapeHTML(v) {
  return String(v)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}
 
export function fmtTime(ts) {
  return new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit" }).format(new Date(ts));
}
 
export function fmtDate(ts) {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", month: "short" }).format(new Date(ts));
}
 
let toastTimer;
export function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
 
export function setState(text) {
  $("#assistantState").textContent = text;
}
 
export function openSheet(id) {
  $(`#${id}`).classList.add("open");
  document.body.style.overflow = "hidden";
}
 
export function closeSheet(id) {
  $(`#${id}`).classList.remove("open");
  document.body.style.overflow = "";
}
 
export function confirmAction(title, body) {
  return new Promise((resolve) => {
    const box = $("#confirmBox");
    $("#confirmTitle").textContent = title;
    $("#confirmBody").textContent = body;
    box.classList.add("open");
    const done = (v) => {
      box.classList.remove("open");
      $("#confirmYes").onclick = null;
      $("#confirmNo").onclick = null;
      resolve(v);
    };
    $("#confirmYes").onclick = () => done(true);
    $("#confirmNo").onclick = () => done(false);
  });
}
 
export function renderMessages(messages) {
  const el = $("#messages");
  el.innerHTML = messages.map((m) => {
    const sources = m.sources?.length
      ? `<ul class="sources">${m.sources.map((s, i) =>
          `<li>[${i + 1}] <a href="${escapeHTML(s.url)}" target="_blank" rel="noopener">${escapeHTML(s.title || s.url)}</a></li>`
        ).join("")}</ul>`
      : "";
    return `<div class="message ${m.role === "user" ? "user" : "ai"}">${escapeHTML(m.text)}${sources}
      <small>${m.role === "user" ? "You" : "NOVA"} · ${fmtTime(m.time)}</small></div>`;
  }).join("");
  el.scrollTop = el.scrollHeight;
}
 
export function showTyping() {
  const el = $("#messages");
  const node = document.createElement("div");
  node.className = "message ai";
  node.id = "typing";
  node.innerHTML = `<span class="typing"><i></i><i></i><i></i></span>`;
  el.appendChild(node);
  el.scrollTop = el.scrollHeight;
}
 
export function hideTyping() {
  $("#typing")?.remove();
}
 
export function renderReminders(reminders, onDelete) {
  const list = $("#reminderList");
  const sorted = [...reminders].sort((a, b) => new Date(a.date) - new Date(b.date));
 
  if (!sorted.length) {
    list.innerHTML = `<div class="reminder"><div class="reminder-time">—</div>
      <div class="reminder-copy"><div class="reminder-title">No reminders yet</div>
      <div class="reminder-date">Say "remind me to call Rahul at 5pm" or tap Add.</div></div></div>`;
    return;
  }
 
  list.innerHTML = sorted.map((r) => `
    <div class="reminder">
      <div class="reminder-time">${fmtTime(r.date)}</div>
      <div class="reminder-copy">
        <div class="reminder-title">${escapeHTML(r.title)}</div>
        <div class="reminder-date">${fmtDate(r.date)}</div>
      </div>
      <button data-del="${r.id}" aria-label="Delete">×</button>
    </div>`).join("");
 
  $$("[data-del]").forEach((b) => b.addEventListener("click", () => onDelete(b.dataset.del)));
}
 
export function setupReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$(".reveal").forEach((el) => io.observe(el));
}
 
export function updateGreeting() {
  const h = new Date().getHours();
  const g = h < 12 ? "Good morning." : h < 17 ? "Good afternoon." : "Good evening.";
  $("#greeting").innerHTML = `${g}<br />What shall we do?`;
}
 
export function updateNetwork() {
  const online = navigator.onLine;
  $("#networkText").textContent = online ? "Online" : "Offline";
  $("#networkDot").classList.toggle("offline", !online);
}
