"""Generate neural-voice MP3s for scripts/{lang}-audio/jobs.json into public/audio/{lang}/.

Requires: pip install edge-tts ; ffmpeg on PATH.
Usage: python3 scripts/de-audio/generate.py [de|ja|zh|zh-de]   (default de; skips files that already exist)
"""
import asyncio
import json
import os
import subprocess
import sys
import tempfile

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LANG = sys.argv[1] if len(sys.argv) > 1 else "de"
OUT = os.path.join(ROOT, "public", "audio", LANG)
JOBS = os.path.join(ROOT, "scripts", f"{LANG}-audio", "jobs.json")
CONCURRENCY = 8
# Japanese clips are short and numerous: 24 kbps mono keeps the repo small and still sounds clean.
# /gym joins clips into one track, so each pair shares a format: ja + zh = 24 kbps, de + zh-de = 32 kbps.
BITRATE = "32k" if LANG in ("de", "zh-de") else "24k"


# What text each existing clip was spoken from: a clip is regenerated when the job's text
# changes (e.g. sent as furigana kana) even though its file name (hash of the shown text) doesn't.
SAID = os.path.join(ROOT, "scripts", f"{LANG}-audio", "said.json")
said = json.load(open(SAID, encoding="utf-8")) if os.path.exists(SAID) else None


async def one(job, sem, stats):
    dest = os.path.join(OUT, job["file"])
    if os.path.exists(dest) and said is not None and said.get(job["file"], job["text"]) != job["text"]:
        os.unlink(dest)
    if os.path.exists(dest):
        stats["skip"] += 1
        return
    async with sem:
        for attempt in range(4):
            try:
                with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tmp:
                    raw = tmp.name
                await edge_tts.Communicate(job["text"], job["voice"]).save(raw)
                # Re-encode to 32 kbps mono: half the size, still clear for speech.
                proc = await asyncio.create_subprocess_exec(
                    "ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-ac", "1", "-b:a", BITRATE, dest,
                    stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
                )
                _, err = await proc.communicate()
                os.unlink(raw)
                if proc.returncode != 0:
                    raise RuntimeError(err.decode())
                stats["done"] += 1
                if stats["done"] % 200 == 0:
                    print(f"{stats['done']} generated…", flush=True)
                return
            except Exception as e:  # noqa: BLE001
                if os.path.exists(dest):
                    os.unlink(dest)
                await asyncio.sleep(2 * (attempt + 1))
                last = e
        stats["fail"] += 1
        print(f"FAILED {job['text'][:60]!r}: {last}", file=sys.stderr)


async def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = json.load(open(JOBS, encoding="utf-8"))
    sem = asyncio.Semaphore(CONCURRENCY)
    stats = {"done": 0, "skip": 0, "fail": 0}
    await asyncio.gather(*(one(j, sem, stats) for j in jobs))
    if said is not None:
        json.dump({j["file"]: j["text"] for j in jobs if os.path.exists(os.path.join(OUT, j["file"]))},
                  open(SAID, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    wanted = {j["file"] for j in jobs}
    stale = [f for f in os.listdir(OUT) if f.endswith(".mp3") and f not in wanted]
    for f in stale:
        os.unlink(os.path.join(OUT, f))
    print(f"generated {stats['done']}, kept {stats['skip']}, failed {stats['fail']}, removed {len(stale)} stale")


asyncio.run(main())
