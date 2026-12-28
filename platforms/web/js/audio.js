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

const HIGH_QUALITY_VOICE_RE = /\b(natural|neural|online|enhanced|premium|siri)\b/i;
const GOOGLE_VOICE_RE = /^google\b/i;
const GOOD_APPLE_VOICE_RE = /\b(samantha|ava|allison|alex|daniel|karen|moira|tessa|serena|victoria)\b/i;
const LEGACY_ROBOTIC_VOICE_RE =
  /\b(microsoft\s+(david|zira|mark|george|hazel|susan|richard|heera|ravi|catherine|james|linda|sean)|espeak|festival)\b/i;

function scoreVoiceQuality(voice) {
  const name = String(voice?.name ?? "");
  let score = 0;
  if (HIGH_QUALITY_VOICE_RE.test(name)) score += 100;
  else if (GOOGLE_VOICE_RE.test(name)) score += 90;
  else if (GOOD_APPLE_VOICE_RE.test(name)) score += 40;

  if (voice?.localService === false) score += 20;
  if (LEGACY_ROBOTIC_VOICE_RE.test(name) && !HIGH_QUALITY_VOICE_RE.test(name)) score -= 50;
  return score;
}

function findBestVoiceForLang(voices, targetLang) {
  const target = targetLang.toLowerCase();
  const matches = target.includes("-")
    ? voices.filter((v) => v.lang?.toLowerCase().replace("_", "-") === target)
    : voices.filter((v) => {
        const normalized = v.lang?.toLowerCase().replace("_", "-") ?? "";
        return normalized === target || normalized.startsWith(`${target}-`);
      });
  if (matches.length === 0) return null;

  let best = matches[0];
  let bestScore = scoreVoiceQuality(best);
  for (let i = 1; i < matches.length; i += 1) {
    const score = scoreVoiceQuality(matches[i]);
    if (score > bestScore) {
      best = matches[i];
      bestScore = score;
    }
  }
  return best;
}

export function pickVoice(voices, tradition, preferredVoiceURI = "auto") {
  if (!voices || voices.length === 0) return null;

  if (preferredVoiceURI && preferredVoiceURI !== "auto") {
    const manual = voices.find((v) => v.voiceURI === preferredVoiceURI || v.name === preferredVoiceURI);
    if (manual) return manual;
  }

  // Always pick ONE single highest-quality voice across the entire app (preferring natural/neural/Google
  // voices over choppy legacy desktop SAPI voices like Microsoft David) so every word and phrase
  // speaks consistently in both Classical and Ecclesiastical modes without switching speakers.
  const preferredLangs = ["la", "en-US", "en-GB", "en", "es-US", "es-MX", "es-ES", "es", "it-IT", "it"];

  for (const lang of preferredLangs) {
    const match = findBestVoiceForLang(voices, lang);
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
      const chosen = pickVoice(voices, tradition, preferredVoiceURI);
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
          const loadedChoice = pickVoice(loadedVoices, tradition, preferredVoiceURI);
          return speakWithUtterance(phonetic, loadedChoice, rate);
        } catch {
          return { method: "visual", spokenText: "", phonetic };
        }
      });

      return {
        method: "speech",
        voiceName: "Loading voice…",
        spokenText: phonetic.tts.en,
        phonetic,
        ready,
      };
    } catch {
      // Fall through to cadence tone only if speechSynthesis itself throws
    }
  }

  const played = playSyllableCadence(phonetic, rate);
  return { method: played ? "cadence" : "visual", spokenText: phonetic.tts.en, phonetic };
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
