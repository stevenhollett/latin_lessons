#!/usr/bin/env python3
"""
Batch-generate studio-quality Classical and Ecclesiastical Latin MP3 audio clips
using Gemini 3.8 Flash-Lite TTS (gemini-3.8-flash-lite-tts) via batched <long pause>
synthesis + verified silence splitting (~75 API requests for the entire 2,500+ clip pack).

Usage:
  $env:GEMINI_API_KEY = "..."
  python scripts/generate_audio.py [--voice Charon] [--rpm 8]
"""

import argparse
import base64
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
import numpy as np
import soundfile as sf

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_ROOT = os.path.join(REPO_ROOT, "common", "audio")
CLIPS_DIR = os.path.join(OUT_ROOT, "clips")
MANIFEST_PATH = os.path.join(OUT_ROOT, "manifest.json")

INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODEL = "gemini-3.8-flash-lite-tts"
DEFAULT_VOICE = "Charon"
COMPRESSION_LEVEL = 0.35  # Crisp ~96-112 kbps mono MP3

CLASSICAL_STYLE = (
    "Classical Restored Latin pronunciation, warm clear studio teacher voice, unhurried diction "
    "with a distinct 1.2-second silent pause between each item: "
    "pronounce w like English w, k and c always hard k, g always hard g, ae like eye, "
    "pure unreduced Latin vowels, rolled r, natural Latin stress"
)
ECCLESIASTICAL_STYLE = (
    "Italian Ecclesiastical Church Latin pronunciation (spoken in Italian style, like a Vatican scholar) "
    "with a distinct 1.2-second silent pause between each item: "
    "pronounce v as English v, c before e/i/ae/oe as ch in church, g before e/i/ae/oe as j in judge, "
    "ae/oe as eh, pure Italian vowels, rolled r"
)


def prep_classical_text(text: str) -> str:
    """Guide Classical /w/ and hard /k/ explicitly so TTS never softens v->v or c->ts/ch."""
    s = re.sub(
        r"([Cc])(?=(?:[eēiīyȳ]|ae|oe|AE|OE|Ae|Oe))",
        lambda m: "K" if m.group(1).isupper() else "k",
        text,
    )
    s = re.sub(r"[Vv]", lambda m: "W" if m.group(0).isupper() else "w", s)
    return s


def trim_silence(samples: np.ndarray, sr: int, threshold: float = 0.005, pad_ms: int = 40) -> np.ndarray:
    if samples.size == 0:
        return samples
    mono = np.abs(samples) if samples.ndim == 1 else np.max(np.abs(samples), axis=1)
    idx = np.where(mono > threshold)[0]
    if idx.size == 0:
        return samples
    pad = int(sr * pad_ms / 1000)
    start = max(0, int(idx[0]) - pad)
    end = min(len(samples), int(idx[-1]) + pad + 1)
    return samples[start:end]


def detect_segments(samples: np.ndarray, sr: int, expected: int, is_phrase: bool) -> list[tuple[int, int]] | None:
    """Split a batched WAV on inter-item silence gaps, returning exact N segments or None."""
    mono = np.abs(samples) if samples.ndim == 1 else np.max(np.abs(samples), axis=1)
    win = max(1, int(sr * 0.02))
    rms = np.sqrt(np.convolve(mono * mono, np.ones(win, dtype=np.float32) / win, mode="same"))

    if expected == 1:
        trimmed_idx = np.where(mono > 0.005)[0]
        if trimmed_idx.size == 0:
            return None
        return [(int(trimmed_idx[0]), int(trimmed_idx[-1]) + 1)]

    gap_candidates = (
        [0.70, 0.60, 0.80, 0.50, 0.90, 0.45, 1.00]
        if is_phrase
        else [0.45, 0.40, 0.55, 0.35, 0.65, 0.30, 0.75]
    )
    thresh_candidates = [0.012, 0.009, 0.016, 0.007, 0.020]
    min_seg_samples = int(sr * 0.08)

    for thresh in thresh_candidates:
        speech = rms > thresh
        raw_segs = []
        in_seg = False
        start = 0
        for i, val in enumerate(speech):
            if val and not in_seg:
                start = i
                in_seg = True
            elif not val and in_seg:
                raw_segs.append([start, i])
                in_seg = False
        if in_seg:
            raw_segs.append([start, len(speech)])

        for min_gap_sec in gap_candidates:
            min_gap = int(sr * min_gap_sec)
            merged = []
            for s, e in raw_segs:
                if merged and (s - merged[-1][1]) < min_gap:
                    merged[-1][1] = e
                else:
                    merged.append([s, e])
            merged = [(s, e) for s, e in merged if (e - s) >= min_seg_samples]
            if len(merged) == expected:
                return merged
    return None


def extract_corpus_from_node() -> list[dict]:
    """Use Node.js to extract every clickable Latin word and phrase from common/."""
    node_code = r"""
import { LESSONS } from './common/curriculum.js';
import { LEXICON } from './common/lexicon.js';
import { CASE_NOTES, CONJUGATION_PARADIGMS, DECLENSION_PARADIGMS, GRAMMAR_GUIDES } from './common/paradigms.js';
import { stripMacrons, tokenizeLatinPassage } from './common/phonetics.js';
import { STORIES } from './common/stories.js';

function normKey(text) {
  return String(text || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

const entries = new Map();

function addWord(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return;
  const k = normKey(clean);
  if (!k || !/[a-zāēīōūȳ]/i.test(k)) return;
  if (!entries.has(k)) entries.set(k, { text: clean, isPhrase: false });
}

function addPhrase(raw) {
  const clean = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!clean) return;
  const tokens = tokenizeLatinPassage(clean);
  const words = tokens.filter((t) => t.type === 'word');
  for (const w of words) addWord(w.value);
  if (words.length >= 2) {
    const k = normKey(clean);
    if (!entries.has(k)) entries.set(k, { text: clean, isPhrase: true });
  }
}

for (const e of LEXICON) {
  addWord(e.latin);
  if (e.citation) {
    for (const t of tokenizeLatinPassage(e.citation)) if (t.type === 'word') addWord(t.value);
  }
  if (e.example) addPhrase(e.example);
}
for (const l of LESSONS) {
  for (const h of l.grammarHighlights || []) {
    if (h.table) {
      for (const row of h.table.rows || []) {
        for (const cell of row) {
          if (cell && typeof cell === 'object' && cell.latin) addPhrase(cell.latin);
        }
      }
    }
  }
  for (const ex of l.exercises || []) {
    if (ex.displayLatin) addPhrase(ex.displayLatin);
    for (const tok of ex.tokens || []) addWord(tok);
  }
}
for (const s of STORIES) {
  addPhrase(s.title);
  for (const ln of s.lines || []) addPhrase(ln.latin);
}
for (const d of DECLENSION_PARADIGMS) {
  for (const r of d.rows) { addWord(r.singular); addWord(r.plural); }
}
for (const c of CONJUGATION_PARADIGMS) {
  for (const rows of Object.values(c.tenses)) {
    for (const r of rows) addWord(r.form);
  }
}
for (const cn of CASE_NOTES) if (cn.exampleLatin) addPhrase(cn.exampleLatin);
for (const g of Object.values(GRAMMAR_GUIDES)) if (g.exampleLatin) addPhrase(g.exampleLatin);

const out = [];
for (const [key, item] of entries.entries()) {
  out.push({
    key,
    strippedKey: stripMacrons(key),
    classicalText: item.text,
    ecclesiasticalText: stripMacrons(item.text),
    isPhrase: item.isPhrase,
  });
}
out.sort((a, b) => a.key.localeCompare(b.key));
console.log(JSON.stringify(out));
"""
    proc = subprocess.run(
        ["node", "-e", node_code],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(proc.stdout)


class RateLimiter:
    def __init__(self, rpm: float):
        self.min_interval = 60.0 / max(rpm, 0.5)
        self.last_call = 0.0

    def wait(self):
        now = time.time()
        delta = now - self.last_call
        if delta < self.min_interval:
            time.sleep(self.min_interval - delta)
        self.last_call = time.time()


def call_tts_api(api_key: str, voice: str, text: str, style: str, limiter: RateLimiter) -> tuple[np.ndarray, int]:
    payload = json.dumps({
        "model": MODEL,
        "store": False,
        "input": [{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": text,
                "annotations": [{
                    "type": "speech_metadata",
                    "style": style,
                }],
            }],
        }],
        "response_format": {"type": "audio"},
        "generation_config": {
            "speech_config": [{"voice": voice}],
        },
    }).encode("utf-8")

    last_err = None
    for attempt in range(6):
        limiter.wait()
        req = urllib.request.Request(
            INTERACTIONS_URL,
            data=payload,
            headers={
                "x-goog-api-key": api_key,
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            audio_b64 = (data.get("output_audio") or {}).get("data")
            if not audio_b64:
                for st in data.get("steps") or []:
                    for c in st.get("content") or []:
                        if c.get("type") == "audio" and c.get("data"):
                            audio_b64 = c["data"]
                            break
                    if audio_b64:
                        break
            if not audio_b64:
                raise RuntimeError("No audio data returned in Gemini response")
            wav_bytes = base64.b64decode(audio_b64)
            return sf.read(io.BytesIO(wav_bytes), dtype="float32")
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "ignore")
            last_err = f"HTTP {e.code}: {body[:220]}"
            if e.code == 429:
                if "per day" in body.lower():
                    raise RuntimeError(f"Daily quota reached: {last_err}")
                m = re.search(r"retry in (\d+)s", body, re.IGNORECASE)
                wait_s = int(m.group(1)) + 2 if m else min(35, 6 * (attempt + 1))
                print(f"    429 RPM limit — sleeping {wait_s}s...", flush=True)
                time.sleep(wait_s)
                continue
            if e.code in (500, 502, 503, 504):
                time.sleep(min(25, 3 * (attempt + 1)))
                continue
            raise RuntimeError(last_err)
        except Exception as e:
            last_err = str(e)
            time.sleep(min(20, 3 * (attempt + 1)))
    raise RuntimeError(f"TTS request failed after retries: {last_err}")


def save_mp3(samples: np.ndarray, sr: int, out_path: str) -> None:
    trimmed = trim_silence(samples, sr)
    tmp_path = out_path + ".tmp.mp3"
    sf.write(
        tmp_path,
        trimmed,
        sr,
        format="MP3",
        subtype="MPEG_LAYER_III",
        compression_level=COMPRESSION_LEVEL,
    )
    os.replace(tmp_path, out_path)


def synthesize_batch_recursive(
    api_key: str,
    voice: str,
    batch: list[tuple[str, str, str]],  # (filename, spoken_text, out_path)
    style: str,
    is_phrase: bool,
    limiter: RateLimiter,
    stats: dict,
) -> None:
    if not batch:
        return
    sep = " <long pause> <long pause> " if is_phrase else " <long pause> "
    formatted = []
    for _, txt, _ in batch:
        t = txt.strip()
        if t and t[-1] not in ".!?":
            t += "."
        formatted.append(t)
    joined_text = sep.join(formatted)

    stats["requests"] += 1
    samples, sr = call_tts_api(api_key, voice, joined_text, style, limiter)
    segs = detect_segments(samples, sr, len(batch), is_phrase)

    if segs is not None and len(segs) == len(batch):
        pad = int(sr * 0.05)
        for (filename, _, out_path), (s, e) in zip(batch, segs):
            clip = samples[max(0, s - pad):min(len(samples), e + pad)]
            save_mp3(clip, sr, out_path)
            stats["clips"] += 1
        return

    if len(batch) == 1:
        save_mp3(samples, sr, batch[0][2])
        stats["clips"] += 1
        return

    mid = len(batch) // 2
    print(f"    Batch size {len(batch)} split mismatch -> subdividing into {mid} + {len(batch) - mid}", flush=True)
    synthesize_batch_recursive(api_key, voice, batch[:mid], style, is_phrase, limiter, stats)
    synthesize_batch_recursive(api_key, voice, batch[mid:], style, is_phrase, limiter, stats)


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate studio Latin MP3 clips via batched Gemini TTS.")
    parser.add_argument("--voice", default=DEFAULT_VOICE, help="Gemini TTS voice name")
    parser.add_argument("--rpm", type=float, default=8.0, help="Max requests per minute")
    parser.add_argument("--word-batch", type=int, default=45, help="Single words per TTS request")
    parser.add_argument("--phrase-batch", type=int, default=20, help="Phrases per TTS request")
    parser.add_argument(
        "--words-only",
        action="store_true",
        help="Only include single-word clips (skip multi-word phrase batches)",
    )
    parser.add_argument(
        "--manifest-only",
        action="store_true",
        help="Skip API calls and write manifest.json from already-generated clips on disk",
    )
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not args.manifest_only and not api_key:
        print("ERROR: GEMINI_API_KEY environment variable is required.", file=sys.stderr)
        return 1

    os.makedirs(CLIPS_DIR, exist_ok=True)
    corpus = extract_corpus_from_node()
    print(f"Extracted {len(corpus)} unique Latin words & phrases from common/", flush=True)

    jobs: dict[str, tuple[str, str, bool]] = {}  # filename -> (spoken_text, mode, is_phrase)
    classical_map: dict[str, str] = {}
    ecclesiastical_map: dict[str, str] = {}
    fallback_cl: dict[str, str] = {}
    fallback_ec: dict[str, str] = {}

    for item in corpus:
        if args.words_only and item["isPhrase"]:
            continue
        cl_text = prep_classical_text(item["classicalText"])
        ec_text = item["ecclesiasticalText"]
        for mode, spoken_text, target_map, fb_map in (
            ("classical", cl_text, classical_map, fallback_cl),
            ("ecclesiastical", ec_text, ecclesiastical_map, fallback_ec),
        ):
            digest = hashlib.sha256(
                f"{MODEL}|{args.voice}|{mode}|{spoken_text.lower()}".encode("utf-8")
            ).hexdigest()[:10]
            filename = f"{digest}.mp3"
            jobs[filename] = (spoken_text, mode, item["isPhrase"])
            target_map[item["key"]] = filename
            stripped = item["strippedKey"]
            if stripped != item["key"] and stripped not in target_map and stripped not in fb_map:
                fb_map[stripped] = filename

    for k in list(fallback_cl.keys()):
        if k in classical_map:
            del fallback_cl[k]
    for k in list(fallback_ec.keys()):
        if k in ecclesiastical_map:
            del fallback_ec[k]

    groups: dict[tuple[str, bool], list[tuple[str, str, str]]] = {
        ("classical", False): [],
        ("classical", True): [],
        ("ecclesiastical", False): [],
        ("ecclesiastical", True): [],
    }
    cached = 0
    for filename, (spoken_text, mode, is_phrase) in sorted(jobs.items()):
        out_path = os.path.join(CLIPS_DIR, filename)
        if os.path.isfile(out_path) and os.path.getsize(out_path) > 500:
            cached += 1
        else:
            groups[(mode, is_phrase)].append((filename, spoken_text, out_path))

    total_pending = sum(len(v) for v in groups.values())
    est_reqs = (
        (len(groups[("classical", False)]) + args.word_batch - 1) // args.word_batch
        + (len(groups[("ecclesiastical", False)]) + args.word_batch - 1) // args.word_batch
        + (len(groups[("classical", True)]) + args.phrase_batch - 1) // args.phrase_batch
        + (len(groups[("ecclesiastical", True)]) + args.phrase_batch - 1) // args.phrase_batch
    )
    print(
        f"Unique studio clips: {len(jobs)} (pending={total_pending}, cached={cached}, est_requests={est_reqs})",
        flush=True,
    )

    limiter = RateLimiter(args.rpm)
    stats = {"requests": 0, "clips": cached}
    t0 = time.time()

    if not args.manifest_only:
        for (mode, is_phrase), items in groups.items():
            if not items:
                continue
            style = CLASSICAL_STYLE if mode == "classical" else ECCLESIASTICAL_STYLE
            batch_size = args.phrase_batch if is_phrase else args.word_batch
            kind = "phrases" if is_phrase else "words"
            print(f"Generating {mode} {kind} ({len(items)} clips in batches of {batch_size})...", flush=True)
            for i in range(0, len(items), batch_size):
                chunk = items[i:i + batch_size]
                synthesize_batch_recursive(api_key, args.voice, chunk, style, is_phrase, limiter, stats)
                elapsed = time.time() - t0
                print(
                    f"  [{stats['clips']}/{len(jobs)}] reqs={stats['requests']} ({elapsed:.0f}s elapsed)",
                    flush=True,
                )

    # Keep only valid clips currently on disk (prunes old Kokoro/unused clips and omits ungenerated entries)
    valid_files = {
        f for f in jobs.keys()
        if os.path.isfile(os.path.join(CLIPS_DIR, f)) and os.path.getsize(os.path.join(CLIPS_DIR, f)) > 500
    }
    classical_map = {k: v for k, v in classical_map.items() if v in valid_files}
    ecclesiastical_map = {k: v for k, v in ecclesiastical_map.items() if v in valid_files}
    fallback_cl = {k: v for k, v in fallback_cl.items() if v in valid_files}
    fallback_ec = {k: v for k, v in fallback_ec.items() if v in valid_files}

    removed = 0
    for existing in os.listdir(CLIPS_DIR):
        if existing.endswith(".mp3") and existing not in valid_files:
            os.remove(os.path.join(CLIPS_DIR, existing))
            removed += 1

    total_bytes = sum(os.path.getsize(os.path.join(CLIPS_DIR, f)) for f in valid_files)
    manifest = {
        "voice": args.voice,
        "voiceLabel": f"{args.voice} (Gemini 3.8 Flash Studio TTS)",
        "model": MODEL,
        "format": "audio/mpeg",
        "clipCount": len(valid_files),
        "classical": classical_map,
        "ecclesiastical": ecclesiastical_map,
        "fallbackClassical": fallback_cl,
        "fallbackEcclesiastical": fallback_ec,
    }
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, separators=(",", ":"))

    elapsed = time.time() - t0
    print(
        f"Done in {elapsed:.1f}s ({stats['requests']} API requests): {len(valid_files)}/{len(jobs)} clips "
        f"(cl={len(classical_map)}, ec={len(ecclesiastical_map)}, "
        f"{total_bytes / (1024 * 1024):.2f} MB total, avg {total_bytes / max(len(valid_files), 1) / 1024:.2f} KB/clip, "
        f"removed {removed} old clips)",
        flush=True,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
