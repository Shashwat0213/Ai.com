export const CONFIG = {
  API_BASE: "https://YOUR-RENDER-URL.onrender.com",
  APP_NAME: "NOVA",
  MAX_HISTORY: 60,

  STORAGE_KEYS: {
    messages: "nova_messages_v1",
    reminders: "nova_reminders_v1",
    settings: "nova_settings_v1",
    google: "nova_google_v1"
  },

  DEFAULT_SETTINGS: {
    voice: true,
    haptic: true,
    language: "hi-IN"
  }
};