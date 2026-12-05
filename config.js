// Change API_BASE to your deployed server URL if the server is hosted separately.
// Keep it "" when the frontend and /api are on the same Vercel project.
export const CONFIG = {
  API_BASE: "",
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
