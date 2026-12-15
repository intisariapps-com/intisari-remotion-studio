#!/usr/bin/env python3
"""
Procedural Built-in SFX Synthesizer (`npm run generate:sfx`, Python 3 stdlib murni).
Menghasilkan 6 efek suara WAV bebas hak cipta (22050 Hz, 16-bit PCM mono, deterministik, anti-clipping)
ke `public/sfx-builtin/` agar proyek publik langsung memiliki suara animasi tanpa `Audio_Library` eksternal.
"""
from __future__ import annotations

import math
import random
import struct
import wave
from pathlib import Path
from typing import Callable, Dict, List

SAMPLE_RATE = 22050
MAX_PEAK_AMP = 0.72  # ~ -2.85 dBFS headroom aman anti-clipping

BUILTIN_SFX_NAMES = (
    "sfx_whoosh",
    "sfx_pop",
    "sfx_tick",
    "sfx_impact",
    "sfx_riser",
    "sfx_chime",
)


def _normalize_samples(samples: List[float], target_peak: float = MAX_PEAK_AMP) -> List[float]:
    peak = max((abs(x) for x in samples), default=0.0)
    if peak <= 1e-9:
        return samples
    scale = min(1.0, target_peak / peak) if peak > target_peak else (target_peak / peak)
    return [max(-0.95, min(0.95, x * scale)) for x in samples]


def _write_mono_wav(out_path: Path, samples: List[float], sample_rate: int = SAMPLE_RATE) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    norm = _normalize_samples(samples)
    pcm = bytearray()
    for s in norm:
        pcm.extend(struct.pack("<h", int(round(s * 32767.0))))
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(bytes(pcm))


def _synth_whoosh() -> List[float]:
    """Transisi sapuan udara halus (0.48s) dengan low-pass sweep."""
    rng = random.Random(101)
    n = int(SAMPLE_RATE * 0.48)
    out: List[float] = []
    lp = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        env = math.sin(math.pi * u) ** 1.4
        alpha = 0.06 + 0.32 * math.sin(math.pi * u)
        noise = rng.uniform(-1.0, 1.0)
        lp = lp + alpha * (noise - lp)
        tone = 0.16 * math.sin(2.0 * math.pi * (160.0 + 260.0 * u) * (i / SAMPLE_RATE))
        out.append((lp * 0.85 + tone) * env)
    return out


def _synth_pop() -> List[float]:
    """UI bullet reveal pop/tap renyah & lembut (0.18s)."""
    n = int(SAMPLE_RATE * 0.18)
    out: List[float] = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        u = i / max(1, n - 1)
        freq = 720.0 * math.exp(-u * 3.8) + 210.0
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        env = math.sin(min(1.0, u / 0.08) * math.pi * 0.5) * math.exp(-t * 28.0)
        out.append((math.sin(phase) + 0.25 * math.sin(2.0 * phase)) * env)
    return out


def _synth_tick() -> List[float]:
    """Detak jam / penanda waktu presisi (0.14s)."""
    rng = random.Random(202)
    n = int(SAMPLE_RATE * 0.14)
    out: List[float] = []
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 58.0)
        sig = (
            0.65 * math.sin(2.0 * math.pi * 1650.0 * t)
            + 0.35 * math.sin(2.0 * math.pi * 3100.0 * t)
            + 0.22 * rng.uniform(-1.0, 1.0) * math.exp(-t * 95.0)
        )
        out.append(sig * env)
    return out


def _synth_impact() -> List[float]:
    """Sub-boom sinematik lembut untuk HeroHook & kartu pembuka (0.90s)."""
    rng = random.Random(303)
    n = int(SAMPLE_RATE * 0.90)
    out: List[float] = []
    phase = 0.0
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        u = i / max(1, n - 1)
        freq = 128.0 * math.exp(-t * 4.5) + 46.0
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        attack = min(1.0, t / 0.012)
        env = attack * math.exp(-t * 3.8) * (1.0 - 0.15 * u)
        noise = rng.uniform(-1.0, 1.0)
        lp = lp + 0.08 * (noise - lp)
        punch = math.sin(phase) * 0.82 + math.sin(phase * 0.5) * 0.28 + lp * 0.35 * math.exp(-t * 9.0)
        out.append(punch * env)
    return out


def _synth_riser() -> List[float]:
    """Swelling tension riser halus untuk alert/metrik penting (0.72s)."""
    rng = random.Random(404)
    n = int(SAMPLE_RATE * 0.72)
    out: List[float] = []
    phase = 0.0
    lp = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        freq = 140.0 + 440.0 * (u ** 1.9)
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        fade_out = 1.0 if u < 0.88 else max(0.0, (1.0 - u) / 0.12)
        env = (u ** 1.35) * fade_out
        noise = rng.uniform(-1.0, 1.0)
        lp = lp + (0.04 + 0.28 * u) * (noise - lp)
        out.append((0.6 * math.sin(phase) + 0.45 * lp) * env)
    return out


def _synth_chime() -> List[float]:
    """Nada lonceng lembut (C6 + G6) untuk highlight positif/selesai (0.65s)."""
    n = int(SAMPLE_RATE * 0.65)
    out: List[float] = []
    for i in range(n):
        t = i / SAMPLE_RATE
        attack = min(1.0, t / 0.008)
        env = attack * math.exp(-t * 5.2)
        sig = (
            0.55 * math.sin(2.0 * math.pi * 1046.5 * t)
            + 0.30 * math.sin(2.0 * math.pi * 1567.98 * t) * math.exp(-t * 2.0)
            + 0.15 * math.sin(2.0 * math.pi * 2093.0 * t) * math.exp(-t * 4.5)
        )
        out.append(sig * env)
    return out


SYNTH_MAP: Dict[str, Callable[[], List[float]]] = {
    "sfx_whoosh": _synth_whoosh,
    "sfx_pop": _synth_pop,
    "sfx_tick": _synth_tick,
    "sfx_impact": _synth_impact,
    "sfx_riser": _synth_riser,
    "sfx_chime": _synth_chime,
}


def generate_all_builtin_sfx(out_dir: Path) -> List[Path]:
    """Menghasilkan seluruh 6 berkas SFX prosedural ke `out_dir` secara deterministik."""
    out_dir.mkdir(parents=True, exist_ok=True)
    written: List[Path] = []
    for name in BUILTIN_SFX_NAMES:
        target = out_dir / f"{name}.wav"
        _write_mono_wav(target, SYNTH_MAP[name]())
        written.append(target)
    return written


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    out_dir = repo_root / "public" / "sfx-builtin"
    files = generate_all_builtin_sfx(out_dir)
    print(f"🔊 Generated {len(files)} procedural built-in SFX WAVs -> {out_dir}")
    for f in files:
        print(f"   - {f.name} ({f.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
