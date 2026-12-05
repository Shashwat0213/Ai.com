import { CONFIG } from "./config.js";
import { store } from "./store.js";
import { api } from "./api.js";
import { createVoice } from "./voice.js";

import {
    $, $$, toast, setState, openSheet, closeSheet, confirmAction,
    renderMessages, showTyping, hideTyping, renderReminders,
    setupReveal, updateGreeting, updateNetwork
} from "./ui.js";


const input = $("#messageInput");

const serverConfigured = Boolean(CONFIG.API_BASE);

let deferredInstall = null;


const voice = createVoice({

    settings: () => store.settings,

    onStateChange: setState,

    onTranscript: (text, error) => {

        if (error) {
            toast(error);
            return;
        }

        sendMessage(text);

    }

});


/* ---------- Local fallback ---------- */

function localReply(message) {

    const t = message.toLowerCase();

    const now = new Date();

    if (/(hello|hi\b|namaste|hey)/.test(t))
        return "Namaste. Main NOVA hoon. Time, date aur reminders abhi kaam karte hain; AI answers server connect hone par aayenge.";

    if (/(time|samay|kitne baje)/.test(t))
        return `Abhi ${new Intl.DateTimeFormat("en-IN", {
            hour: "2-digit",
            minute: "2-digit"
        }).format(now)} hai.`;

    if (/(date|tarikh|aaj kaun)/.test(t))
        return `Aaj ${new Intl.DateTimeFormat("en-IN", {
            dateStyle: "full"
        }).format(now)} hai.`;

    if (/(reminder|yaad dila)/.test(t)) {
        openSheet("reminderSheet");
        return "Reminder panel khol diya hai.";
    }

    if (!navigator.onLine)
        return "Device offline hai. Reminders aur basic commands kaam karenge; AI answers connection aane par resume honge.";

    if (!serverConfigured)
        return "Server abhi connect nahi hai. config.js mein API_BASE set karne ke baad AI, research, Gmail aur Calendar kaam karenge.";

    return "Server se connect nahi ho paya. Thodi der baad dobara try karein.";

}


/* ---------- Reminder intent parser ---------- */

function parseReminder(message) {

    const m = message.match(
        /remind(?: me)?(?: to)? (.+?) (?:at|ko) (\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)?/i
    );

    if (!m) return null;

    let hour = Number(m[2]);

    const minute = Number(m[3] || 0);

    const suffix = (m[4] || "").toLowerCase();

    if (suffix === "pm" && hour < 12) hour += 12;

    if (suffix === "am" && hour === 12) hour = 0;

    const date = new Date();

    date.setHours(hour, minute, 0, 0);

    if (date < new Date()) {
        date.setDate(date.getDate() + 1);
    }

    return {
        title: m[1].trim(),
        date: date.toISOString()
    };

}


/* ---------- Chat ---------- */

async function sendMessage(custom) {

    const text = (custom ?? input.value).trim();

    if (!text) return;

    haptic();

    store.addMessage("user", text);

    renderMessages(store.messages);

    input.value = "";
    input.style.height = "42px";

    setState("Thinking");

    showTyping();


    const quick = parseReminder(text);

    if (quick) {

        hideTyping();

        saveReminder(quick);

        const reply = `Done. "${quick.title}" ka reminder ${new Date(quick.date).toLocaleString("en-IN")} par set hai.`;

        store.addMessage("ai", reply);

        renderMessages(store.messages);

        setState("Ready");

        voice.speak(reply);

        return;

    }


    if (!serverConfigured) {

        await new Promise((r) => setTimeout(r, 400));

        hideTyping();

        const reply = localReply(text);

        store.addMessage("ai", reply);

        renderMessages(store.messages);

        setState("Ready");

        voice.speak(reply);

        return;

    }


    try {

        const data = await api.chat({

            message: text,

            history: store.historyForModel(),

            language: store.settings.language,

            googleConnected: store.google.connected

        });


        hideTyping();


        if (data.pendingAction) {

            const ok = await confirmAction(
                data.pendingAction.title,
                data.pendingAction.summary
            );

            if (ok) {

                const result = await api.googleAction(
                    data.pendingAction.type,
                    data.pendingAction.payload
                );

                store.addMessage("ai", result.message || "Done.");

            } else {

                store.addMessage("ai", "Theek hai, action cancel kar diya.");

            }

        } else {

            store.addMessage("ai", data.reply, {
                sources: data.sources || []
            });

        }


        renderMessages(store.messages);

        setState("Ready");

        voice.speak(data.reply);


    } catch (err) {

        hideTyping();

        const reply = localReply(text);

        store.addMessage("ai", reply);

        renderMessages(store.messages);

        setState("Ready");

        voice.speak(reply);

    }

}


/* ---------- Reminders ---------- */

function haptic(pattern = 20) {

    if (store.settings.haptic && navigator.vibrate) {
        navigator.vibrate(pattern);
    }

}


function scheduleReminder(r) {

    const delay = new Date(r.date).getTime() - Date.now();

    if (delay <= 0 || delay > 2147483647) return;


    setTimeout(async () => {

        if ("Notification" in window && Notification.permission === "granted") {

            const reg = await navigator.serviceWorker?.getRegistration();

            if (reg) {

                reg.showNotification("NOVA reminder", {
                    body: r.title,
                    icon: "icons/icon-192.png",
                    tag: r.id,
                    vibrate: [100, 60, 100]
                });

            } else {

                new Notification("NOVA reminder", {
                    body: r.title
                });

            }

        }

        toast(r.title);

        voice.speak(`Reminder: ${r.title}`);

        haptic([100, 60, 100]);

    }, delay);

}


function saveReminder({ title, date }) {

    const r = {

        id: crypto.randomUUID?.() || String(Date.now()),

        title,

        date,

        createdAt: Date.now()

    };

    store.addReminder(r);

    renderReminders(store.reminders, deleteReminder);

    scheduleReminder(r);

    toast("Reminder saved.");

    haptic([30, 40, 30]);

}


function deleteReminder(id) {

    store.removeReminder(id);

    renderReminders(store.reminders, deleteReminder);

    toast("Reminder deleted.");

}


/* ---------- Files ---------- */

async function handleFiles(files) {

    if (!files.length) return;

    const names = files.map(
        (f) => `${f.name} (${Math.ceil(f.size / 1024)} KB)`
    ).join("\n");

    store.addMessage("user", `Attached:\n${names}`);

    renderMessages(store.messages);


    if (!serverConfigured) {

        store.addMessage(
            "ai",
            "Files select ho gayi hain. Analysis ke liye server connect karna hoga (config.js → API_BASE)."
        );

        renderMessages(store.messages);

        return;

    }


    setState("Analysing");

    showTyping();

    try {

        const data = await api.analyseFiles(files);

        hideTyping();

        store.addMessage("ai", data.reply);

    } catch {

        hideTyping();

        store.addMessage(
            "ai",
            "File analysis server se connect nahi ho paya. Server aur GROQ_API_KEY check karein."
        );

    }

    renderMessages(store.messages);

    setState("Ready");

}


/* ---------- Google ---------- */

async function refreshGoogle() {

    if (!serverConfigured) {

        store.saveGoogle({ connected: false });

    } else {

        try {

            const s = await api.googleStatus();

            store.saveGoogle({
                connected: s.connected,
                email: s.email || ""
            });

        } catch {

            store.saveGoogle({ connected: false });

        }

    }


    const el = $("#googleStatus");

    el.textContent = store.google.connected
        ? `Google: ${store.google.email}`
        : "Google: not connected";

    el.classList.toggle("on", store.google.connected);

    $("#googleConnect").textContent =
        store.google.connected ? "Connected" : "Connect";

}


/* ---------- Wiring ---------- */

function bind() {

    $("#sendButton").addEventListener("click", () => sendMessage());


    input.addEventListener("keydown", (e) => {

        if (e.key === "Enter" && !e.shiftKey) {

            e.preventDefault();

            sendMessage();

        }

    });


    input.addEventListener("input", () => {

        input.style.height = "42px";

        input.style.height = `${Math.min(input.scrollHeight, 120)}px`;

    });


    $("#clearChat").addEventListener("click", () => {

        store.clearMessages();

        renderMessages(store.messages);

        toast("Conversation cleared.");

    });


    $("#focusChat").addEventListener("click", () => {

        $("#chatSection").scrollIntoView({
            behavior: "smooth"
        });

        setTimeout(() => input.focus(), 450);

    });


    $("#attachButton").addEventListener("click", () =>
        $("#fileInput").click()
    );


    $("#fileInput").addEventListener("change", (e) => {

        handleFiles([...e.target.files]);

        e.target.value = "";

    });


    $$("[data-action]").forEach((b) =>

        b.addEventListener("click", () => {

            const a = b.dataset.action;

            if (a === "files") return $("#fileInput").click();

            const prompts = {

                research: "Research mode: aaj ki top AI news summarise karo with sources",

                email: "Meri latest 5 unread emails summarise karo",

                calendar: "Aaj aur kal ka schedule dikhao"

            };

            $("#chatSection").scrollIntoView({
                behavior: "smooth"
            });

            sendMessage(prompts[a]);

        })

    );


    $$("[data-nav]").forEach((b) =>

        b.addEventListener("click", () => {

            $$("[data-nav]").forEach((x) =>
                x.classList.remove("active")
            );

            b.classList.add("active");

            const t = b.dataset.nav;

            if (t === "home") {
                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });
            }

            if (t === "chat") {

                $("#chatSection").scrollIntoView({
                    behavior: "smooth"
                });

                setTimeout(() => input.focus(), 450);

            }

            if (t === "reminders") {

                $("#remindersSection").scrollIntoView({
                    behavior: "smooth"
                });

            }

            if (t === "settings") {
                openSheet("settingsSheet");
            }

        })

    );


    $("#addReminderButton").addEventListener("click", () =>
        openSheet("reminderSheet")
    );


    $("#reminderForm").addEventListener("submit", (e) => {

        e.preventDefault();

        saveReminder({

            title: $("#reminderTitle").value.trim(),

            date: new Date(
                $("#reminderDate").value
            ).toISOString()

        });

        e.target.reset();

        closeSheet("reminderSheet");

    });


    $$("[data-close-sheet]").forEach((b) =>

        b.addEventListener("click", () =>
            closeSheet(b.dataset.closeSheet)
        )

    );


    $$(".sheet").forEach((s) =>

        s.addEventListener("click", (e) => {

            if (e.target === s) closeSheet(s.id);

        })

    );


    // Settings

    const vt = $("#voiceToggle");
    const ht = $("#hapticToggle");
    const ls = $("#languageSelect");

    vt.classList.toggle("on", store.settings.voice);

    ht.classList.toggle("on", store.settings.haptic);

    ls.value = store.settings.language;


    vt.addEventListener("click", () => {

        store.saveSettings({
            voice: !store.settings.voice
        });

        vt.classList.toggle("on", store.settings.voice);

        if (!store.settings.voice) voice.stopSpeaking();

    });


    ht.addEventListener("click", () => {

        store.saveSettings({
            haptic: !store.settings.haptic
        });

        ht.classList.toggle("on", store.settings.haptic);

        haptic();

    });


    ls.addEventListener("change", () =>
        store.saveSettings({ language: ls.value })
    );


    $("#googleConnect").addEventListener("click", () => {

        if (!serverConfigured)
            return toast("Pehle config.js mein API_BASE set karo.");

        if (store.google.connected)
            return toast("Already connected.");

        window.location.href = api.googleAuthUrl();

    });


    $("#notificationButton").addEventListener("click", async () => {

        if (!("Notification" in window))
            return toast("Notifications not supported.");

        const p = await Notification.requestPermission();

        toast(
            p === "granted"
                ? "Notifications enabled."
                : "Permission not granted."
        );

    });


    // Install

    window.addEventListener("beforeinstallprompt", (e) => {

        e.preventDefault();

        deferredInstall = e;

    });


    $("#installButton").addEventListener("click", async () => {

        if (deferredInstall) {

            deferredInstall.prompt();

            await deferredInstall.userChoice;

            deferredInstall = null;

            return;

        }

        toast("Browser menu → Add to Home screen");

    });


    window.addEventListener("online", updateNetwork);

    window.addEventListener("offline", updateNetwork);

}


/* ---------- Initialization ---------- */

async function init() {

    updateGreeting();

    updateNetwork();

    setupReveal();

    renderMessages(store.messages);

    renderReminders(store.reminders, deleteReminder);

    store.reminders.forEach(scheduleReminder);

    bind();


    if ("serviceWorker" in navigator) {

        navigator.serviceWorker.register("sw.js?v=3").catch(() => {});

    }


    const params = new URLSearchParams(location.search);

    if (params.get("google") === "connected") {

        toast("Google Workspace connected.");

        history.replaceState({}, "", location.pathname);

    }


    if (params.get("voice") === "1") {

        setTimeout(() => voice.toggle(), 600);

        history.replaceState({}, "", location.pathname);

    }


    refreshGoogle();


    if (serverConfigured) {

        const h = await api.health();

        if (!h.ok) toast("Server offline: local mode active.");

    }

}


init(); 