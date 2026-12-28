#!/usr/bin/env python3
"""
Batch-generate studio-quality Classical and Ecclesiastical Latin MP3 audio clips
driven directly by exact IPA from common/phonetics.js using Kokoro-82M ONNX.

Usage:
  python scripts/generate_audio.py --model-dir <dir-with-kokoro-v1.0.onnx-and-voices-v1.0.bin>
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import soundfile as sf
from kokoro_onnx import Kokoro

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_ROOT = os.path.join(REPO_ROOT, "common", "audio")
CLIPS_DIR = os.path.join(OUT_ROOT, "clips")
MANIFEST_PATH = os.path.join(OUT_ROOT, "manifest.json")

DEFAULT_VOICE = "im_nicola"
DEFAULT_SPEED = 0.92
COMPRESSION_LEVEL = 0.75

IPA_VOWELS = set("aeiouɛɪɔʊy")


def move_stress_to_vowel(ipa_word: str) -> str:
    """Move primary stress mark directly before the stressed vowel (Kokoro/espeak-ng convention)."""
    syls = ipa_word.replace("[", "").replace("]", "").split(".")
    out = []
    for s in syls:
        if "ˈ" in s:
            s_clean = s.replace("ˈ", "")
            idx = next((i for i, ch in enumerate(s_clean) if ch in IPA_VOWELS), None)
            if idx is not None:
                s = s_clean[:idx] + "ˈ" + s_clean[idx:]
            else:
                s = s_clean
        out.append(s)
    return "".join(out)


def to_kokoro_ipa(raw_ipa: str, vocab: set) -> str:
    """Convert bracketed Latin IPA (word or multi-word phrase) into clean Kokoro phonemes."""
    s = re.sub(r"\[[^\]]+\]", lambda m: move_stress_to_vowel(m.group(0)), raw_ipa)
    s = s.replace("ʷ", "w").replace("ʏ", "y")
    return "".join(ch for ch in s if ch in vocab).strip()


def extract_corpus_from_node() -> list[dict]:
    """Use Node.js to extract every clickable Latin word and phrase + exact IPA from common/."""
    node_code = r"""
import { LESSONS } from './common/curriculum.js';
import { LEXICON } from './common/lexicon.js';
import { CASE_NOTES, CONJUGATION_PARADIGMS, DECLENSION_PARADIGMS, GRAMMAR_GUIDES } from './common/paradigms.js';
import { pronounceLatin, stripMacrons, tokenizeLatinPassage } from './common/phonetics.js';
import { STORIES } from './common/stories.js';

function normKey(text) {
  return String(text || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

const entries = new Map(); // normKey -> { text, isPhrase }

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
  for (const r of d.rows) {
    addWord(r.singular);
    addWord(r.plural);
  }
}
for (const c of CONJUGATION_PARADIGMS) {
  for (const rows of Object.values(c.tenses)) {
    for (const r of rows) addWord(r.form);
  }
}
for (const cn of CASE_NOTES) {
  if (cn.exampleLatin) addPhrase(cn.exampleLatin);
}
for (const g of Object.values(GRAMMAR_GUIDES)) {
  if (g.exampleLatin) addPhrase(g.exampleLatin);
}

function buildIpa(text, isPhrase, mode) {
  if (!isPhrase) return pronounceLatin(text, mode).ipa;
  return tokenizeLatinPassage(text)
    .map((t) => (t.type === 'word' ? pronounceLatin(t.value, mode).ipa : t.value))
    .join('');
}

const out = [];
for (const [key, item] of entries.entries()) {
  out.push({
    key,
    strippedKey: stripMacrons(key),
    text: item.text,
    isPhrase: item.isPhrase,
    classicalIpa: buildIpa(item.text, item.isPhrase, 'classical'),
    ecclesiasticalIpa: buildIpa(item.text, item.isPhrase, 'ecclesiastical'),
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


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate static Kokoro-82M Latin MP3 clips.")
    parser.add_argument(
        "--model-dir",
        default=os.environ.get("KOKORO_MODEL_DIR", ""),
        help="Directory containing kokoro-v1.0.onnx and voices-v1.0.bin",
    )
    parser.add_argument("--voice", default=DEFAULT_VOICE, help="Kokoro voice ID")
    parser.add_argument("--speed", type=float, default=DEFAULT_SPEED, help="Kokoro speech speed")
    args = parser.parse_args()

    model_path = os.path.join(args.model_dir, "kokoro-v1.0.onnx")
    voices_path = os.path.join(args.model_dir, "voices-v1.0.bin")
    if not os.path.isfile(model_path) or not os.path.isfile(voices_path):
        print(f"ERROR: Missing model files in '{args.model_dir}'", file=sys.stderr)
        return 1

    os.makedirs(CLIPS_DIR, exist_ok=True)
    corpus = extract_corpus_from_node()
    print(f"Extracted {len(corpus)} unique Latin words & phrases from common/")

    kokoro = Kokoro(model_path, voices_path)
    vocab = set(kokoro.tokenizer.vocab.keys())

    # Deduplicate synthesis jobs by content hash of (voice, speed, kokoro_ipa)
    jobs: dict[str, str] = {}
    classical_map: dict[str, str] = {}
    ecclesiastical_map: dict[str, str] = {}
    fallback_cl: dict[str, str] = {}
    fallback_ec: dict[str, str] = {}

    for item in corpus:
        for mode, raw_ipa, target_map, fb_map in (
            ("classical", item["classicalIpa"], classical_map, fallback_cl),
            ("ecclesiastical", item["ecclesiasticalIpa"], ecclesiastical_map, fallback_ec),
        ):
            k_ipa = to_kokoro_ipa(raw_ipa, vocab)
            if not k_ipa:
                continue
            digest = hashlib.sha256(f"{args.voice}|{args.speed:.2f}|{k_ipa}".encode("utf-8")).hexdigest()[:10]
            filename = f"{digest}.mp3"
            jobs[filename] = k_ipa
            target_map[item["key"]] = filename
            stripped = item["strippedKey"]
            if stripped != item["key"] and stripped not in target_map and stripped not in fb_map:
                fb_map[stripped] = filename

    # Remove any stripped fallback keys that already exist as exact keys
    for k in list(fallback_cl.keys()):
        if k in classical_map:
            del fallback_cl[k]
    for k in list(fallback_ec.keys()):
        if k in ecclesiastical_map:
            del fallback_ec[k]

    print(f"Unique deduplicated IPA clips to synthesize: {len(jobs)}")
    t0 = time.time()
    synthesized = 0
    skipped = 0
    total_jobs = len(jobs)

    for idx, (filename, k_ipa) in enumerate(sorted(jobs.items()), start=1):
        out_path = os.path.join(CLIPS_DIR, filename)
        if os.path.isfile(out_path) and os.path.getsize(out_path) > 0:
            skipped += 1
        else:
            samples, sr = kokoro.create(k_ipa, voice=args.voice, speed=args.speed, is_phonemes=True)
            sf.write(
                out_path,
                samples,
                sr,
                format="MP3",
                subtype="MPEG_LAYER_III",
                compression_level=COMPRESSION_LEVEL,
            )
            synthesized += 1

        if idx % 200 == 0 or idx == total_jobs:
            elapsed = time.time() - t0
            rate = idx / max(elapsed, 0.01)
            print(f"  [{idx}/{total_jobs}] synthesized={synthesized} skipped={skipped} ({rate:.1f} clips/s)")

    # Remove stale clip files no longer referenced by manifest
    valid_files = set(jobs.keys())
    removed = 0
    for existing in os.listdir(CLIPS_DIR):
        if existing.endswith(".mp3") and existing not in valid_files:
            os.remove(os.path.join(CLIPS_DIR, existing))
            removed += 1

    total_bytes = sum(os.path.getsize(os.path.join(CLIPS_DIR, f)) for f in valid_files)

    manifest = {
        "voice": args.voice,
        "voiceLabel": "Nicola (Kokoro-82M Neural IPA)",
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
        f"Done in {elapsed:.1f}s: {len(valid_files)} clips "
        f"({total_bytes / (1024 * 1024):.2f} MB total, avg {total_bytes / max(len(valid_files), 1) / 1024:.2f} KB/clip, "
        f"removed {removed} stale)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
