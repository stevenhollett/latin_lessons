/**
 * Browser pronunciation audio engine:
 * Plays pre-generated Kokoro-82M studio MP3 clips driven by exact Classical & Ecclesiastical IPA
 * (one consistent voice across every device and browser), falling back seamlessly to a single
 * high-quality browser SpeechSynthesis voice (for custom Translator words or manual voice selection)
 * and a Web Audio syllable-stress cadence cue when no voices exist.
 */

import { pronounceLatin, pronounceLatinPhrase, stripMacrons, tokenizeLatinPassage } from "../../../common/phonetics.js";

const AUDIO_ASSET_VERSION = "__APP_VERSION__";
const STUDIO_AUDIO_BASE = new URL("../../../common/audio/", import.meta.url);

let audioCtx = null;
let activeSpeakRequestId = 0;
let activeAudioEl = null;
let studioManifest = null;
let studioManifestPromise = null;

function normalizeAudioKey(text = "") {
  return String(text).trim().replace(/\s+/g, " ").toLowerCase();
}

export function resetStudioAudioForTest(manifest = null) {
  studioManifest = manifest;
  studioManifestPromise = manifest ? Promise.resolve(manifest) : null;
  if (activeAudioEl) {
    try {
      activeAudioEl.pause?.();
    } catch {}
    activeAudioEl = null;
  }
}

export function loadStudioAudioManifest() {
  if (studioManifest) return Promise.resolve(studioManifest);
  if (studioManifestPromise) return studioManifestPromise;
  if (typeof window === "undefined" || typeof fetch !== "function") {
    return Promise.resolve(null);
  }

  const manifestUrl = new URL("manifest.json", STUDIO_AUDIO_BASE);
  if (AUDIO_ASSET_VERSION && !AUDIO_ASSET_VERSION.startsWith("__")) {
    manifestUrl.searchParams.set("v", AUDIO_ASSET_VERSION);
  }

  studioManifestPromise = fetch(manifestUrl.href)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && typeof data === "object" && data.classical && data.ecclesiastical) {
        studioManifest = data;
        return studioManifest;
      }
      return null;
    })
    .catch(() => null);

  return studioManifestPromise;
}

export function lookupStudioClip(manifest, rawText, tradition = "classical", fallbackWord = "") {
  if (!manifest) return null;
  const mode = tradition === "ecclesiastical" ? "ecclesiastical" : "classical";
  const primaryMap = mode === "ecclesiastical" ? manifest.ecclesiastical : manifest.classical;
  const fallbackMap = mode === "ecclesiastical" ? manifest.fallbackEcclesiastical : manifest.fallbackClassical;

  const candidates = [];
  const rawKey = normalizeAudioKey(rawText);
  if (rawKey) candidates.push(rawKey);
  const wordKey = normalizeAudioKey(fallbackWord);
  if (wordKey && wordKey !== rawKey) candidates.push(wordKey);

  for (const key of candidates) {
    const exactFile = primaryMap?.[key];
    if (exactFile) {
      return {
        filename: exactFile,
        url: new URL(`clips/${exactFile}`, STUDIO_AUDIO_BASE).href,
        voiceLabel: manifest.voiceLabel || "Nicola (Studio Latin)",
      };
    }
    const stripped = stripMacrons(key);
    const fbFile = primaryMap?.[stripped] || fallbackMap?.[stripped];
    if (fbFile) {
      return {
        filename: fbFile,
        url: new URL(`clips/${fbFile}`, STUDIO_AUDIO_BASE).href,
        voiceLabel: manifest.voiceLabel || "Nicola (Studio Latin)",
      };
    }
  }
  return null;
}

function stopActivePlayback() {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause?.();
      activeAudioEl.currentTime = 0;
    } catch {}
    activeAudioEl = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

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
  stopActivePlayback();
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

function speakWithBrowserFallback(phonetic, tradition, rate, preferredVoiceURI, requestId) {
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

function playStudioClipSequence(steps, rawLabel, phonetic, tradition, rate, preferredVoiceURI, requestId) {
  stopActivePlayback();
  const AudioCtor = window.Audio || globalThis.Audio;
  const playbackRate = rate < 0.8 ? 0.72 : 1.0;
  const voiceLabel = steps[0]?.clip?.voiceLabel || "Charon (Studio Latin)";

  const runSequence = async () => {
    for (let i = 0; i < steps.length; i += 1) {
      if (requestId !== activeSpeakRequestId) {
        return { method: "cancelled", spokenText: "", phonetic };
      }
      const { clip, pauseAfterMs } = steps[i];
      const audio = new AudioCtor(clip.url);
      audio.playbackRate = playbackRate;
      if ("preservesPitch" in audio) audio.preservesPitch = true;
      activeAudioEl = audio;

      await new Promise((resolve, reject) => {
        audio.addEventListener?.("ended", resolve, { once: true });
        audio.addEventListener?.("error", reject, { once: true });
        const pr = audio.play();
        if (pr && typeof pr.then === "function") {
          pr.then(() => {
            if (typeof audio.addEventListener !== "function") resolve();
          }, reject);
        } else if (typeof audio.addEventListener !== "function") {
          resolve();
        }
      });

      if (i + 1 < steps.length && pauseAfterMs > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, pauseAfterMs));
      }
    }
    return {
      method: "studio",
      voiceName: voiceLabel,
      spokenText: rawLabel,
      clipUrls: steps.map((s) => s.clip.url),
      phonetic,
    };
  };

  const ready = runSequence().catch(() => {
    if (requestId !== activeSpeakRequestId) {
      return { method: "cancelled", spokenText: "", phonetic };
    }
    return speakWithBrowserFallback(phonetic, tradition, rate, preferredVoiceURI, requestId);
  });

  return {
    method: "studio",
    voiceName: voiceLabel,
    spokenText: rawLabel,
    clipUrl: steps[0]?.clip?.url,
    clipUrls: steps.map((s) => s.clip.url),
    phonetic,
    ready,
  };
}

function buildPhraseStudioSequence(manifest, rawPhrase, tradition) {
  if (!manifest) return null;
  const tokens = tokenizeLatinPassage(String(rawPhrase ?? "").trim());
  const steps = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok.type !== "word") continue;
    const clip = lookupStudioClip(manifest, tok.value, tradition);
    if (!clip) return null;
    const nextText = tokens[i + 1]?.type === "text" ? tokens[i + 1].value : "";
    const pauseAfterMs = /[.!?]/.test(nextText) ? 280 : /[,;:]/.test(nextText) ? 170 : 65;
    steps.push({ clip, pauseAfterMs });
  }
  return steps.length > 0 ? steps : null;
}

function playStudioAudioClip(clip, rawLabel, phonetic, tradition, rate, preferredVoiceURI, requestId) {
  stopActivePlayback();
  const AudioCtor = window.Audio || globalThis.Audio;
  const audio = new AudioCtor(clip.url);
  audio.playbackRate = rate < 0.8 ? 0.72 : 1.0;
  if ("preservesPitch" in audio) {
    audio.preservesPitch = true;
  }
  activeAudioEl = audio;

  const playResult = audio.play();
  if (playResult && typeof playResult.then === "function") {
    const ready = playResult
      .then(() => ({
        method: "studio",
        voiceName: clip.voiceLabel,
        spokenText: rawLabel,
        clipUrl: clip.url,
        phonetic,
      }))
      .catch(() => {
        if (requestId !== activeSpeakRequestId) {
          return { method: "cancelled", spokenText: "", phonetic };
        }
        return speakWithBrowserFallback(phonetic, tradition, rate, preferredVoiceURI, requestId);
      });

    return {
      method: "studio",
      voiceName: clip.voiceLabel,
      spokenText: rawLabel,
      clipUrl: clip.url,
      phonetic,
      ready,
    };
  }

  return {
    method: "studio",
    voiceName: clip.voiceLabel,
    spokenText: rawLabel,
    clipUrl: clip.url,
    phonetic,
  };
}

function tryPlayFromManifest(manifest, rawText, phonetic, isPhrase, tradition, rate, preferredVoiceURI, requestId) {
  const fallbackWord = phonetic.word || "";
  const clip = lookupStudioClip(manifest, rawText, tradition, fallbackWord);
  if (clip) {
    return playStudioAudioClip(clip, rawText.trim(), phonetic, tradition, rate, preferredVoiceURI, requestId);
  }
  if (isPhrase) {
    const seq = buildPhraseStudioSequence(manifest, rawText, tradition);
    if (seq) {
      return playStudioClipSequence(seq, rawText.trim(), phonetic, tradition, rate, preferredVoiceURI, requestId);
    }
  }
  return null;
}

function speakPhoneticPayload(rawText, phonetic, hasContent, tradition, rate, preferredVoiceURI, isPhrase = false) {
  const requestId = ++activeSpeakRequestId;
  if (!hasContent) return { method: "visual", spokenText: "", phonetic };

  const wantsStudio = (!preferredVoiceURI || preferredVoiceURI === "auto") && typeof window !== "undefined";
  const hasAudioElement = wantsStudio && typeof (window.Audio || globalThis.Audio) === "function";

  if (hasAudioElement) {
    // Fast synchronous path once manifest is loaded (preserves iOS/Safari user-gesture audio unlock)
    if (studioManifest) {
      const played = tryPlayFromManifest(
        studioManifest,
        rawText,
        phonetic,
        isPhrase,
        tradition,
        rate,
        preferredVoiceURI,
        requestId
      );
      if (played) return played;
    } else if (typeof fetch === "function") {
      // Cold-start first click while manifest is still fetching
      const ready = loadStudioAudioManifest().then((loaded) => {
        if (requestId !== activeSpeakRequestId) {
          return { method: "cancelled", spokenText: "", phonetic };
        }
        const played = tryPlayFromManifest(
          loaded,
          rawText,
          phonetic,
          isPhrase,
          tradition,
          rate,
          preferredVoiceURI,
          requestId
        );
        if (played) return played.ready ? played.ready : played;
        const fallback = speakWithBrowserFallback(phonetic, tradition, rate, preferredVoiceURI, requestId);
        return fallback.ready ? fallback.ready : fallback;
      });
      return {
        method: "studio",
        voiceName: "Loading studio audio…",
        spokenText: rawText.trim(),
        phonetic,
        ready,
      };
    }
  }

  return speakWithBrowserFallback(phonetic, tradition, rate, preferredVoiceURI, requestId);
}

export function speakLatinWord(rawWord, tradition = "classical", rate = 0.92, preferredVoiceURI = "auto") {
  const phonetic = pronounceLatin(rawWord, tradition);
  return speakPhoneticPayload(
    String(rawWord ?? ""),
    phonetic,
    Boolean(phonetic.word),
    tradition,
    rate,
    preferredVoiceURI,
    false
  );
}

export function speakLatinPhrase(rawPhrase, tradition = "classical", rate = 0.9, preferredVoiceURI = "auto") {
  const phonetic = pronounceLatinPhrase(rawPhrase, tradition);
  return speakPhoneticPayload(
    String(rawPhrase ?? ""),
    phonetic,
    phonetic.wordCount > 0,
    tradition,
    rate,
    preferredVoiceURI,
    true
  );
}

// Warm up studio audio manifest and OS voices immediately on boot
if (typeof window !== "undefined") {
  loadStudioAudioManifest();
  if ("speechSynthesis" in window) {
    warmUpSpeechVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", () => {
      warmUpSpeechVoices();
    });
  }
}
