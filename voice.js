import { api } from "./api.js";
import { $ } from "./ui.js";
 
export function createVoice({ settings, onTranscript, onStateChange }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const orb = $("#voiceOrb");
  const viz = $("#visualizer");
  const audio = $("#ttsAudio");
  let recognition = null;
  let listening = false;
 
  function setListening(v) {
    listening = v;
    orb.classList.toggle("listening", v);
    viz.classList.toggle("active", v);
    onStateChange(v ? "Listening" : "Ready");
  }
 
  if (Recognition) {
    recognition = new Recognition();
    recognition.interimResults = true;
    recognition.continuous = false;
 
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = (e) => {
      const map = {
        "not-allowed": "Microphone permission denied.",
        "no-speech": "No speech detected.",
        network: "Voice input needs internet."
      };
      onStateChange("Ready");
      setListening(false);
      onTranscript(null, map[e.error] || "Voice input failed.");
    };
    recognition.onresult = (event) => {
      let interim = "", final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t; else interim += t;
      }
      if (interim) $("#messageInput").value = interim;
      if (final) onTranscript(final.trim());
    };
  }
 
  function toggle() {
    if (!recognition) {
      onTranscript(null, "Voice recognition not supported in this browser.");
      return;
    }
    if (listening) { recognition.stop(); return; }
    recognition.lang = settings().language;
    try { recognition.start(); } catch { /* already started */ }
  }
 
  async function speak(text) {
    if (!settings().voice || !text) return;
    stopSpeaking();
    orb.classList.add("speaking");
    onStateChange("Speaking");
 
    if (navigator.onLine) {
      try {
        const blob = await api.speak(text.slice(0, 1200), settings().language);
        audio.src = URL.createObjectURL(blob);
        audio.onended = () => { orb.classList.remove("speaking"); onStateChange("Ready"); };
        await audio.play();
        return;
      } catch { /* fall through to browser TTS */ }
    }
 
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = settings().language;
      u.rate = 1; u.pitch = 1;
      u.onend = () => { orb.classList.remove("speaking"); onStateChange("Ready"); };
      speechSynthesis.speak(u);
    } else {
      orb.classList.remove("speaking");
      onStateChange("Ready");
    }
  }
 
  function stopSpeaking() {
    audio.pause();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    orb.classList.remove("speaking");
  }
 
  orb.addEventListener("click", toggle);
 
  return { toggle, speak, stopSpeaking, supported: Boolean(recognition) };
}
