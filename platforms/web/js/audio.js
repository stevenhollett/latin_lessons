/**
 * Browser pronunciation audio engine:
 * Matches each voice's language orthography (la / it / es / en) so Romance TTS voices
 * never spell out English respelling clusters like "ihta" or "eht", and falls back to
 * a Web Audio syllable-stress cadence cue when no voices exist.
 */

import { pronounceLatin } from "../../../common/phonetics.js";

let audioCtx = null;

export function listAvailableVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  try {
    return window.speechSynthesis.getVoices() || [];
  } catch {
    return [];
  }
}

function pickVoice(voices, tradition, preferredVoiceURI = "auto") {
  if (!voices || voices.length === 0) return null;

  if (preferredVoiceURI && preferredVoiceURI !== "auto") {
    const manual = voices.find((v) => v.voiceURI === preferredVoiceURI || v.name === preferredVoiceURI);
    if (manual) return manual;
  }

  // Prefer Latin -> Italian -> Spanish -> English for both traditions so pure 5 vowels are preserved.
  const preferredLangs = ["la", "it-IT", "it", "es-ES", "es-MX", "es", "en-US", "en-GB", "en"];

  for (const lang of preferredLangs) {
    const exact = voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase());
    if (exact) return exact;
    const prefix = voices.find((v) => v.lang?.toLowerCase().startsWith(lang.split("-")[0].toLowerCase()));
    if (prefix) return prefix;
  }
  return voices[0];
}

function selectTextForVoice(voiceLang, phonetic) {
  const lang = String(voiceLang || "").toLowerCase();
  if (lang.startsWith("la")) return phonetic.tts.la;
  if (lang.startsWith("it")) return phonetic.tts.it;
  if (lang.startsWith("es")) return phonetic.tts.es;
  if (lang.startsWith("en")) return phonetic.tts.en;
  if (/^(pt|fr|ro|ca)/.test(lang)) return phonetic.tts.it;
  return phonetic.tts.en;
}

function playSyllableCadence(phonetic, rate = 0.9) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass || !phonetic?.syllables?.length) return false;
  try {
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const stepSec = Math.max(0.16, 0.24 / Math.max(0.5, rate));
    const start = audioCtx.currentTime + 0.02;

    phonetic.syllables.forEach((_, idx) => {
      const stressed = idx === phonetic.stressedIndex;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.value = stressed ? 460 : 330;

      const t0 = start + idx * stepSec;
      const dur = stressed ? stepSec * 0.72 : stepSec * 0.55;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(stressed ? 0.14 : 0.07, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
    return true;
  } catch {
    return false;
  }
}

export function speakLatinWord(rawWord, tradition = "classical", rate = 0.92, preferredVoiceURI = "auto") {
  const phonetic = pronounceLatin(rawWord, tradition);
  if (!phonetic.word) return { method: "visual", spokenText: "", phonetic };

  if ("speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function") {
    try {
      const voices = window.speechSynthesis.getVoices();
      const chosen = pickVoice(voices, tradition, preferredVoiceURI);
      if (chosen) {
        window.speechSynthesis.cancel();
        const spokenText = selectTextForVoice(chosen.lang, phonetic);
        const utter = new SpeechSynthesisUtterance(spokenText);
        utter.voice = chosen;
        utter.lang = chosen.lang;
        utter.rate = Math.max(0.55, Math.min(1.2, rate));
        window.speechSynthesis.speak(utter);
        return { method: "speech", voiceName: chosen.name, spokenText, phonetic };
      }
    } catch {
      // Fall through to cadence tone
    }
  }

  const played = playSyllableCadence(phonetic, rate);
  return { method: played ? "cadence" : "visual", spokenText: phonetic.tts.it, phonetic };
}

// Warm up voices list asynchronously where browsers support it
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.addEventListener?.("voiceschanged", () => {
    window.speechSynthesis.getVoices();
  });
}
