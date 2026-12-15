import math
import struct
import sys
import tempfile
import unittest
import wave
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from generate_procedural_sfx import BUILTIN_SFX_NAMES, generate_all_builtin_sfx  # noqa: E402
from audio_qc_analyzer import analyze_wav_audio_qc, format_audio_qc_line  # noqa: E402


def _write_test_sine_wav(path: Path, amp: float, duration_sec: float = 1.0, sr: int = 22050) -> None:
    n = int(sr * duration_sec)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for i in range(n):
            sample = amp * math.sin(2.0 * math.pi * 440.0 * (i / sr))
            clamped = max(-1.0, min(1.0, sample))
            frames.extend(struct.pack("<h", int(round(clamped * 32767))))
        wf.writeframes(bytes(frames))


class ProceduralSfxAndAudioQcTests(unittest.TestCase):
    def test_generate_all_builtin_sfx_creates_six_valid_non_clipping_wavs(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "sfx-builtin"
            generated = generate_all_builtin_sfx(out_dir)
            self.assertEqual(len(generated), 6)
            for name in BUILTIN_SFX_NAMES:
                wav_path = out_dir / f"{name}.wav"
                self.assertTrue(wav_path.is_file(), f"Missing generated SFX: {wav_path}")
                self.assertGreater(wav_path.stat().st_size, 4000)
                qc = analyze_wav_audio_qc(wav_path)
                self.assertGreater(qc.duration_sec, 0.1)
                self.assertEqual(qc.clipping_samples, 0, f"SFX {name} tidak boleh clipping")
                self.assertLess(qc.peak_dbfs, -0.5)

    def test_audio_qc_analyzer_detects_ok_too_quiet_and_clipping(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ok_wav = root / "ok.wav"
            quiet_wav = root / "quiet.wav"
            clip_wav = root / "clip.wav"

            _write_test_sine_wav(ok_wav, amp=0.35)      # ~ -9 dBFS peak, ~ -12 dBFS RMS
            _write_test_sine_wav(quiet_wav, amp=0.015)  # ~ -36 dBFS peak (terlalu pelan)
            _write_test_sine_wav(clip_wav, amp=1.35)    # ter-clamp keras -> clipping

            qc_ok = analyze_wav_audio_qc(ok_wav)
            self.assertEqual(qc_ok.status, "OK")
            self.assertIn("OK", format_audio_qc_line(qc_ok))

            qc_quiet = analyze_wav_audio_qc(quiet_wav)
            self.assertEqual(qc_quiet.status, "TOO_QUIET")
            self.assertLess(qc_quiet.rms_dbfs, -28.0)

            qc_clip = analyze_wav_audio_qc(clip_wav)
            self.assertEqual(qc_clip.status, "CLIPPING")
            self.assertGreater(qc_clip.clipping_samples, 100)


if __name__ == "__main__":
    unittest.main()
