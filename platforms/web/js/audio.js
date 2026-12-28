/**
 * Browser pronunciation audio engine:
 * Matches each voice's language orthography (la / it / es / en) so Romance TTS voices
 * never spell out English respelling clusters like "ihta" or "eht", and falls back to
 * a Web Audio syllable-stress cadence cue when no voices exist.
 */

import { pronounceLatin, pronounceLatinPhrase } from "../../../common/phonetics.js";

let audioCtx = null;
let activeSpeakRequestId = 0;

export function listAvailableVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  try {
    return window.speechSynthesis.getVoices() || [];
  } catch {
    return [];
  }
}

export function warmUpSpeechVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  return listAvailableVoices();
}

function waitForVoices(timeoutMs = 1200) {
  const existing = listAvailableVoices();
  if (existing.length > 0) return Promise.resolve(existing);
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return Promise.resolve([]);

  return new Promise((resolve) => {
    let done = false;
    const synth = window.speechSynthesis;

    const finish = (voices) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      window.clearInterval(poll);
      synth.removeEventListener?.("voiceschanged", onVoicesChanged);
      resolve(voices);
    };

    const onVoicesChanged = () => {
      const loaded = listAvailableVoices();
      if (loaded.length > 0) finish(loaded);
    };

    synth.addEventListener?.("voiceschanged", onVoicesChanged);
    const poll = window.setInterval(() => {
      const loaded = listAvailableVoices();
      if (loaded.length > 0) finish(loaded);
    }, 40);
    const timer = window.setTimeout(() => {
      finish(listAvailableVoices());
    }, timeoutMs);
  });
}

function pickVoice(voices, tradition, preferredVoiceURI = "auto", phonetic = null) {
  if (!voices || voices.length === 0) return null;

  if (preferredVoiceURI && preferredVoiceURI !== "auto") {
    const manual = voices.find((v) => v.voiceURI === preferredVoiceURI || v.name === preferredVoiceURI);
    if (manual) return manual;
  }

  // Words with 3-consonant codas (e.g. urbs -> [ʊrps]) are spelled out letter-by-letter
  // by Spanish/Italian TTS engines as acronyms; route them to an English voice ("oorps").
  const preferredLangs = phonetic?.preferEnglishTts
    ? ["la", "en-US", "en-GB", "en", "es-US", "es-MX", "es-ES", "es", "it-IT", "it"]
    : tradition === "ecclesiastical"
      ? ["la", "it-IT", "it", "es-US", "es-MX", "es-ES", "es", "en-US", "en-GB", "en"]
      : ["la", "es-US", "es-MX", "es-ES", "es", "it-IT", "it", "en-US", "en-GB", "en"];

  for (const lang of preferredLangs) {
    const target = lang.toLowerCase();
    const match = target.includes("-")
      ? voices.find((v) => v.lang?.toLowerCase().replace("_", "-") === target)
      : voices.find((v) => {
          const normalized = v.lang?.toLowerCase().replace("_", "-") ?? "";
          return normalized === target || normalized.startsWith(`${target}-`);
        });
    if (match) return match;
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

function speakWithUtterance(phonetic, chosenVoice, rate) {
  window.speechSynthesis.cancel();
  const spokenText = chosenVoice
    ? selectTextForVoice(chosenVoice.lang, phonetic)
    : phonetic.tts.en;
  const utter = new SpeechSynthesisUtterance(spokenText);
  if (chosenVoice) {
    utter.voice = chosenVoice;
    utter.lang = chosenVoice.lang;
  } else {
    utter.lang = "en-US";
  }
  utter.rate = Math.max(0.55, Math.min(1.2, rate));
  window.speechSynthesis.speak(utter);
  return {
    method: "speech",
    voiceName: chosenVoice ? chosenVoice.name : "Default system voice",
    spokenText,
    phonetic,
  };
}

function speakPhoneticPayload(phonetic, hasContent, tradition, rate, preferredVoiceURI) {
  const requestId = ++activeSpeakRequestId;
  if (!hasContent) return { method: "visual", spokenText: "", phonetic };

  if ("speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function") {
    try {
      const voices = listAvailableVoices();
      const chosen = pickVoice(voices, tradition, preferredVoiceURI, phonetic);
      if (chosen) {
        return speakWithUtterance(phonetic, chosen, rate);
      }

      // Cold start: OS voices are still enumerating asynchronously.
      // Wait for voiceschanged rather than falling through to oscillator beeps.
      const ready = waitForVoices(1200).then((loadedVoices) => {
        if (requestId !== activeSpeakRequestId) {
          return { method: "cancelled", spokenText: "", phonetic };
        }
        try {
          const loadedChoice = pickVoice(loadedVoices, tradition, preferredVoiceURI, phonetic);
          return speakWithUtterance(phonetic, loadedChoice, rate);
        } catch {
          return { method: "visual", spokenText: "", phonetic };
        }
      });

      const fallbackSpoken = phonetic?.preferEnglishTts
        ? phonetic.tts.en
        : tradition === "ecclesiastical"
          ? phonetic.tts.it
          : phonetic.tts.es;
      return {
        method: "speech",
        voiceName: "Loading voice…",
        spokenText: fallbackSpoken,
        phonetic,
        ready,
      };
    } catch {
      // Fall through to cadence tone only if speechSynthesis itself throws
    }
  }

  const played = playSyllableCadence(phonetic, rate);
  const fallbackSpoken = phonetic?.preferEnglishTts
    ? phonetic.tts.en
    : tradition === "ecclesiastical"
      ? phonetic.tts.it
      : phonetic.tts.es;
  return { method: played ? "cadence" : "visual", spokenText: fallbackSpoken, phonetic };
}

export function speakLatinWord(rawWord, tradition = "classical", rate = 0.92, preferredVoiceURI = "auto") {
  const phonetic = pronounceLatin(rawWord, tradition);
  return speakPhoneticPayload(phonetic, Boolean(phonetic.word), tradition, rate, preferredVoiceURI);
}

export function speakLatinPhrase(rawPhrase, tradition = "classical", rate = 0.9, preferredVoiceURI = "auto") {
  const phonetic = pronounceLatinPhrase(rawPhrase, tradition);
  return speakPhoneticPayload(phonetic, phonetic.wordCount > 0, tradition, rate, preferredVoiceURI);
}

// Warm up voices list immediately (required by Chromium to kick off OS voice loading)
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  warmUpSpeechVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => {
    warmUpSpeechVoices();
  });
}
