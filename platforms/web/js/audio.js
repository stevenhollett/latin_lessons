/**
 * Browser pronunciation audio engine:
 * Prefers Web Speech API with best phonetic voice (la / it-IT / es-ES / default),
 * and gracefully falls back to a Web Audio syllable-stress cadence cue when no voices exist.
 */

import { pronounceLatin } from "../../../common/phonetics.js";

let audioCtx = null;

function pickVoice(voices, tradition) {
  if (!voices || voices.length === 0) return null;
  const preferredLangs =
    tradition === "ecclesiastical"
      ? ["la", "it-IT", "it", "es-ES", "en-US"]
      : ["la", "es-ES", "it-IT", "en-US", "en-GB"];

  for (const lang of preferredLangs) {
    const exact = voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase());
    if (exact) return exact;
    const prefix = voices.find((v) => v.lang?.toLowerCase().startsWith(lang.split("-")[0].toLowerCase()));
    if (prefix) return prefix;
  }
  return voices[0];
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

export function speakLatinWord(rawWord, tradition = "classical", rate = 0.92) {
  const phonetic = pronounceLatin(rawWord, tradition);
  if (!phonetic.word) return { method: "visual", phonetic };

  if ("speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function") {
    try {
      const voices = window.speechSynthesis.getVoices();
      const chosen = pickVoice(voices, tradition);
      if (chosen) {
        window.speechSynthesis.cancel();
        const useRaw =
          tradition === "ecclesiastical" && /^it/i.test(chosen.lang)
            ? phonetic.word
            : phonetic.ttsRespelling;
        const utter = new SpeechSynthesisUtterance(useRaw);
        utter.voice = chosen;
        utter.lang = chosen.lang || phonetic.ttsLang;
        utter.rate = Math.max(0.55, Math.min(1.2, rate));
        window.speechSynthesis.speak(utter);
        return { method: "speech", voiceName: chosen.name, phonetic };
      }
    } catch {
      // Fall through to cadence tone
    }
  }

  const played = playSyllableCadence(phonetic, rate);
  return { method: played ? "cadence" : "visual", phonetic };
}

// Warm up voices list asynchronously where browsers support it
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.addEventListener?.("voiceschanged", () => {
    window.speechSynthesis.getVoices();
  });
}
