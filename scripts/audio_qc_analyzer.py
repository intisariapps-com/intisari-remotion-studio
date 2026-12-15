#!/usr/bin/env python3
"""
Audio QC Analyzer (`scripts/audio_qc_analyzer.py`, Python 3 stdlib murni — terinspirasi `Earshot`).
Mengukur Peak dBFS, RMS dBFS, jumlah sampel clipping, dan rasio hening pada berkas WAV PCM
sebelum render dimulai agar masalah suara terlalu pelan atau pecah terdeteksi sejak awal.
"""
from __future__ import annotations

import math
import struct
import sys
import wave
from dataclasses import dataclass
from pathlib import Path


@dataclass
class AudioQcReport:
    path: str
    duration_sec: float
    sample_rate: int
    channels: int
    peak_dbfs: float
    rms_dbfs: float
    clipping_samples: int
    silence_ratio: float
    status: str  # "OK" | "TOO_QUIET" | "CLIPPING"
    advice: str


def _amp_to_dbfs(amp: float) -> float:
    if amp <= 1e-9:
        return -96.0
    return round(20.0 * math.log10(min(1.0, amp)), 2)


def analyze_wav_audio_qc(wav_path: Path) -> AudioQcReport:
    """Menganalisis berkas WAV PCM (16-bit/8-bit) tanpa dependensi eksternal."""
    with wave.open(str(wav_path), "rb") as wf:
        channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        sample_rate = wf.getframerate()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)

    duration_sec = round(nframes / max(1, sample_rate), 3)
    if sampwidth != 2 or not raw:
        return AudioQcReport(
            path=str(wav_path),
            duration_sec=duration_sec,
            sample_rate=sample_rate,
            channels=channels,
            peak_dbfs=-96.0,
            rms_dbfs=-96.0,
            clipping_samples=0,
            silence_ratio=1.0,
            status="TOO_QUIET",
            advice="Format bukan PCM 16-bit atau audio kosong.",
        )

    total_samples = len(raw) // 2
    # Stride ringan pada berkas panjang (> 1M sampel) agar analisis tetap < 150ms
    stride = max(1, total_samples // 400_000)
    peak_int = 0
    sum_sq = 0.0
    clipping = 0
    silent = 0
    counted = 0

    for idx in range(0, total_samples, stride):
        val = struct.unpack_from("<h", raw, idx * 2)[0]
        abs_val = abs(val)
        if abs_val > peak_int:
            peak_int = abs_val
        if abs_val >= 32760:
            clipping += stride
        if abs_val < 164:  # < ~ -46 dBFS dianggap hening
            silent += 1
        norm = val / 32768.0
        sum_sq += norm * norm
        counted += 1

    peak_amp = peak_int / 32768.0
    rms_amp = math.sqrt(sum_sq / max(1, counted))
    peak_dbfs = _amp_to_dbfs(peak_amp)
    rms_dbfs = _amp_to_dbfs(rms_amp)
    silence_ratio = round(silent / max(1, counted), 3)

    if clipping >= 32:
        status = "CLIPPING"
        advice = "Terdeteksi puncak audio pecah (>= -0.01 dBFS); turunkan gain voiceover 2-3 dB."
    elif rms_dbfs < -28.0 and peak_dbfs < -18.0:
        status = "TOO_QUIET"
        advice = "Audio terlalu pelan (RMS < -28 dBFS); pertimbangkan normalisasi voiceover."
    else:
        status = "OK"
        advice = "Level loudness & headroom aman untuk mixing BGM/SFX."

    return AudioQcReport(
        path=str(wav_path),
        duration_sec=duration_sec,
        sample_rate=sample_rate,
        channels=channels,
        peak_dbfs=peak_dbfs,
        rms_dbfs=rms_dbfs,
        clipping_samples=clipping,
        silence_ratio=silence_ratio,
        status=status,
        advice=advice,
    )


def format_audio_qc_line(qc: AudioQcReport) -> str:
    icon = "✅" if qc.status == "OK" else "⚠️"
    return (
        f"{icon} Audio QC [{qc.status}] | Peak {qc.peak_dbfs:.1f} dBFS | "
        f"RMS {qc.rms_dbfs:.1f} dBFS | Clip={qc.clipping_samples} | "
        f"Hening={int(round(qc.silence_ratio * 100))}%"
    )


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python scripts/audio_qc_analyzer.py <path_to.wav>")
        return 1
    target = Path(sys.argv[1])
    if not target.is_file():
        print(f"❌ File WAV tidak ditemukan: {target}")
        return 1
    qc = analyze_wav_audio_qc(target)
    print(format_audio_qc_line(qc))
    print(f"   Catatan: {qc.advice}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
