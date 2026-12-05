// API_BASE: your deployed server URL, no trailing slash.
// Example after Render deploy: "https://nova-api.onrender.com"
// Leave "" until the server exists; the app then runs in local mode.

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