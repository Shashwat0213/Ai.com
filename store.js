import { CONFIG } from "./config.js";
 
const K = CONFIG.STORAGE_KEYS;
 
function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
 
function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
 
export const welcome = {
  role: "ai",
  text: "Namaste. Main NOVA hoon. Hindi, Hinglish ya English, jaise chahein baat karein.",
  time: Date.now()
};
 
export const store = {
  messages: read(K.messages, [welcome]),
  reminders: read(K.reminders, []),
  settings: { ...CONFIG.DEFAULT_SETTINGS, ...read(K.settings, {}) },
  google: read(K.google, { connected: false, email: "" }),
 
  addMessage(role, text, extra = {}) {
    this.messages.push({ role, text, time: Date.now(), ...extra });
    this.messages = this.messages.slice(-CONFIG.MAX_HISTORY);
    write(K.messages, this.messages);
  },
 
  clearMessages() {
    this.messages = [{ ...welcome, time: Date.now() }];
    write(K.messages, this.messages);
  },
 
  historyForModel() {
    return this.messages.slice(-12).map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.text
    }));
  },
 
  addReminder(reminder) {
    this.reminders.push(reminder);
    write(K.reminders, this.reminders);
  },
 
  removeReminder(id) {
    this.reminders = this.reminders.filter((r) => r.id !== id);
    write(K.reminders, this.reminders);
  },
 
  saveSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    write(K.settings, this.settings);
  },
 
  saveGoogle(patch) {
    this.google = { ...this.google, ...patch };
    write(K.google, this.google);
  }
};
