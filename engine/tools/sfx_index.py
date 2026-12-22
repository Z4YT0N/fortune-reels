"""Index every sound in assets/sfx-library into one searchable JSON file.

    python -I engine/tools/sfx_index.py                    build / refresh assets/sfx-library/index.json
    python -I engine/tools/sfx_index.py find whoosh soft   search by words (id, category, tags, description)

Each entry: id, pack, path, category, dur, sync (seconds from the file start to the moment that must meet the
picture), lufs-like rms, licence, text. sfx-kit entries keep the sync point measured by its authors; every other
pack gets the time of its loudest 5 ms window.
Place a sound at:  start = moment - sync
"""
import array
import json
import math
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

LIB = Path(__file__).resolve().parents[2] / "assets" / "sfx-library"
OUT = LIB / "index.json"
AUDIO = {".wav", ".mp3", ".ogg", ".m4a"}
LICENCE = {
    "sfx-kit": "CC0-1.0 (github.com/wyzowl/sfx-kit)",
    "uisfx": "CC0-1.0 (github.com/romainsimon/uisfx)",
    "owner-pack-2026-11": "supplied by the owner",
}
RATE = 16000
WIN = RATE // 200


def measure(path: Path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-nostdin", "-threads", "1", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
        capture_output=True,
    ).stdout
    pcm = array.array("h")
    pcm.frombytes(raw[: len(raw) // 2 * 2])
    if not pcm:
        return None
    best, at, total = 0.0, 0, 0.0
    for i in range(0, len(pcm), WIN):
        energy = sum(v * v for v in pcm[i : i + WIN])
        total += energy
        if energy > best:
            best, at = energy, i
    rms = math.sqrt(total / len(pcm)) / 32768
    return {
        "dur": round(len(pcm) / RATE, 3),
        "sync": round((at + WIN / 2) / RATE, 3),
        "rms_db": round(20 * math.log10(rms), 1) if rms > 0 else -99,
    }


def entry(path: Path):
    rel = path.relative_to(LIB).as_posix()
    pack = rel.split("/")[0]
    data = measure(path)
    if data is None:
        return {"path": rel, "error": "no audio decoded"}
    return {
        "id": f"{pack}/{path.stem}" if pack != "uisfx" else f"uisfx/{path.parent.name}/{path.stem}",
        "pack": pack,
        "path": rel,
        "category": path.parent.name,
        **data,
        "licence": LICENCE.get(pack, "see the pack folder"),
        "text": " ".join(rel.replace("-", " ").replace("_", " ").replace("/", " ").rsplit(".", 1)[0].lower().split()),
    }


def build():
    kit = json.loads((LIB / "sfx-kit" / "sounds.json").read_text(encoding="utf-8"))["sounds"]
    items = [
        {
            "id": f"sfx-kit/{s['id']}",
            "pack": "sfx-kit",
            "path": f"sfx-kit/{s['file']}",
            "category": s["category"],
            "dur": s["duration"],
            "sync": s["sync"]["at"],
            "meets": s["sync"]["meets"],
            "rms_db": s["level"]["lufs"],
            "licence": LICENCE["sfx-kit"],
            "text": " ".join([s["id"], s["category"], s["description"], *s["use_for"], *s["tags"]]).lower(),
        }
        for s in kit
    ]
    files = sorted(p for p in LIB.rglob("*") if p.suffix.lower() in AUDIO and p.relative_to(LIB).parts[0] != "sfx-kit")
    with ThreadPoolExecutor(3) as pool:
        items += list(pool.map(entry, files))
    bad = [i for i in items if "error" in i]
    items = [i for i in items if "error" not in i]
    OUT.write_text(json.dumps(items, ensure_ascii=False, indent=0), encoding="utf-8")
    packs = {}
    for i in items:
        packs[i["pack"]] = packs.get(i["pack"], 0) + 1
    print(len(items), "sounds", packs)
    for b in bad:
        print("skipped:", b["path"], b["error"])


def find(words):
    for i in json.loads(OUT.read_text(encoding="utf-8")):
        if all(w.lower() in i["text"] for w in words):
            print(f"{i['id']:52} {i['dur']:6.2f}s sync {i['sync']:.3f} {i['rms_db']:6.1f} dB")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) > 2 and sys.argv[1] == "find":
        find(sys.argv[2:])
    else:
        build()
