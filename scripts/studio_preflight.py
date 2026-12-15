#!/usr/bin/env python3
"""
Modul Pre-Flight Render Gate, Deteksi Spek Komputer Aktual, Estimasi ETA Render (Lokal vs Modal),
& Quick Edit Audio di Terminal untuk `scripts/studio_launcher.py` (Python 3 stdlib murni).
"""
from __future__ import annotations

import ctypes
import json
import os
import platform
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

try:
    from audio_qc_analyzer import analyze_wav_audio_qc, format_audio_qc_line
except ImportError:
    try:
        from scripts.audio_qc_analyzer import analyze_wav_audio_qc, format_audio_qc_line
    except ImportError:
        analyze_wav_audio_qc = None
        format_audio_qc_line = None


@dataclass
class HardwareSpecs:
    cpu_name: str
    cpu_cores: int
    ram_total_gb: float
    ram_avail_gb: float
    gpu_name: str


@dataclass
class RenderEtaEstimate:
    target: str
    min_sec: int
    max_sec: int
    est_fps: float
    label: str


def format_duration_human(seconds: float) -> str:
    """Memformat detik ke format manusia yang mudah dibaca (misal '11m 32s' atau '45s')."""
    s = max(0, int(round(seconds)))
    if s < 60:
        return f"{s}s"
    mins, rem = divmod(s, 60)
    if mins < 60:
        return f"{mins}m {rem:02d}s"
    hrs, rem_m = divmod(mins, 60)
    return f"{hrs}j {rem_m:02d}m"


def _read_windows_cpu_name() -> str:
    if os.name != "nt":
        try:
            if platform.system() == "Darwin":
                out = subprocess.run(
                    ["sysctl", "-n", "machdep.cpu.brand_string"],
                    capture_output=True,
                    text=True,
                    timeout=1.5,
                ).stdout.strip()
                if out:
                    return out
            elif Path("/proc/cpuinfo").is_file():
                for line in Path("/proc/cpuinfo").read_text(encoding="utf-8", errors="ignore").splitlines():
                    if line.lower().startswith("model name") and ":" in line:
                        return line.split(":", 1)[1].strip()
        except Exception:
            pass
        return platform.processor() or platform.machine() or "Unknown CPU"
    try:
        import winreg

        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"HARDWARE\DESCRIPTION\System\CentralProcessor\0") as key:
            val, _ = winreg.QueryValueEx(key, "ProcessorNameString")
            return str(val).strip()
    except Exception:
        return platform.processor() or "Windows CPU"


def _read_windows_memory_gb() -> Tuple[float, float]:
    if os.name != "nt":
        try:
            if Path("/proc/meminfo").is_file():
                info: Dict[str, int] = {}
                for line in Path("/proc/meminfo").read_text(encoding="utf-8", errors="ignore").splitlines():
                    parts = line.split()
                    if len(parts) >= 2 and parts[1].isdigit():
                        info[parts[0].rstrip(":")] = int(parts[1])
                total_kb = info.get("MemTotal", 0)
                avail_kb = info.get("MemAvailable", info.get("MemFree", 0))
                if total_kb > 0:
                    return (round(total_kb / (1024 ** 2), 1), round(avail_kb / (1024 ** 2), 1))
            if platform.system() == "Darwin":
                out = subprocess.run(
                    ["sysctl", "-n", "hw.memsize"],
                    capture_output=True,
                    text=True,
                    timeout=1.5,
                ).stdout.strip()
                if out.isdigit():
                    total_gb = round(int(out) / (1024 ** 3), 1)
                    return (total_gb, round(total_gb * 0.5, 1))
        except Exception:
            pass
        return (16.0, 8.0)
    try:
        class MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong),
                ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong),
                ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong),
                ("ullAvailVirtual", ctypes.c_ulonglong),
                ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]

        stat = MEMORYSTATUSEX()
        stat.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(stat)):
            gb = 1024 ** 3
            return (round(stat.ullTotalPhys / gb, 1), round(stat.ullAvailPhys / gb, 1))
    except Exception:
        pass
    return (16.0, 8.0)


def _read_windows_gpu_name() -> str:
    if os.name != "nt":
        return "Apple Silicon / Metal" if platform.system() == "Darwin" else "Default GPU (Linux)"
    try:
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-Command", "(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join ' + '"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=2.5,
        )
        out = (proc.stdout or "").strip()
        if out:
            return out
    except Exception:
        pass
    return "Integrated / Unknown GPU"


def detect_local_hardware() -> HardwareSpecs:
    """Membaca spek CPU, RAM, dan GPU aktual pada mesin lokal secara cepat & aman."""
    ram_total, ram_avail = _read_windows_memory_gb()
    return HardwareSpecs(
        cpu_name=_read_windows_cpu_name(),
        cpu_cores=max(1, os.cpu_count() or 4),
        ram_total_gb=ram_total,
        ram_avail_gb=ram_avail,
        gpu_name=_read_windows_gpu_name(),
    )


def estimate_render_duration(
    total_frames: int,
    width: int,
    height: int,
    video_scenes: int,
    hw: HardwareSpecs,
    target: str = "local",
    is_smoke: bool = False,
) -> RenderEtaEstimate:
    """
    Menghitung estimasi durasi render (Lokal vs Modal Cloud 12-Chunk) berbasis spek aktual
    dan benchmark nyata repositori (`Mencari_Kerja`: 26.954 frames = 692.5s di Modal).
    """
    frames = 60 if is_smoke else max(1, int(total_frames))
    pixel_ratio = max(0.5, (max(1, width) * max(1, height)) / (1920 * 1080))
    video_factor = 1.0 + min(0.35, max(0, video_scenes) * 0.015)

    if target == "modal":
        overhead = 45.0 if is_smoke else 60.0
        est_fps = 42.0 / (pixel_ratio * video_factor)
        mid = overhead + (frames / max(5.0, est_fps))
    else:
        eff_cores = min(max(1, hw.cpu_cores), 16)
        ram_factor = 0.72 if hw.ram_total_gb < 12.0 else (0.9 if hw.ram_total_gb < 16.0 else 1.0)
        est_fps = max(1.8, (eff_cores * 1.15 * ram_factor) / (pixel_ratio * video_factor))
        mid = 18.0 + (frames / est_fps)

    min_sec = max(10, int(round(mid * 0.85)))
    max_sec = max(min_sec + 5, int(round(mid * 1.20)))
    label = f"~{format_duration_human(min_sec)} – {format_duration_human(max_sec)}"
    return RenderEtaEstimate(
        target=target,
        min_sec=min_sec,
        max_sec=max_sec,
        est_fps=round(est_fps, 1),
        label=label,
    )


def inspect_manifest_preflight(manifest_path: Path, effects_path: Optional[Path] = None) -> Dict[str, Any]:
    """Membaca manifest aktif & effects JSON untuk menghasilkan ringkasan audit pre-flight."""
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    effects: Dict[str, Any] = {}
    if effects_path and effects_path.is_file():
        try:
            effects = json.loads(effects_path.read_text(encoding="utf-8"))
        except Exception:
            effects = {}

    res = manifest.get("resolution") or {}
    width = int(res.get("width") or 1920)
    height = int(res.get("height") or 1080)
    fps = int(manifest.get("fps") or 30)
    total_frames = int(manifest.get("totalFrames") or 0)
    total_dur = float(manifest.get("totalDuration") or (total_frames / max(1, fps)))
    stats = manifest.get("stats") or {}
    video_scenes = int(stats.get("videoScenes") or 0)
    image_scenes = int(stats.get("imageScenes") or 0)

    audio_design = manifest.get("audioDesign") or {}
    bgm = audio_design.get("bgm")
    sfx_cues = audio_design.get("sfxCues") or []
    scenes = manifest.get("scenes") or []
    active_vid_audio = [s for s in scenes if s.get("mediaType") == "video" and float(s.get("videoAudioVolume") or 0) > 0]
    vid_vol = float(active_vid_audio[0].get("videoAudioVolume") or 0) if active_vid_audio else 0.0

    sub_policy = manifest.get("subtitlePolicy") or {}
    sub_mode = str(sub_policy.get("mode") or "all")
    sub_layout = str(sub_policy.get("layout") or "center-kinetic")

    pending_blueprints = len(effects.get("proposedNewPresets") or [])
    raw_audio_cfg = effects.get("audioDesign") or {}
    preset_auto_sfx = bool(raw_audio_cfg.get("presetAutoSfx", False))
    sfx_gain = float(raw_audio_cfg.get("sfxGain") or 2.2)

    audio_qc_line: Optional[str] = None
    audio_qc_status: Optional[str] = None
    audio_file_rel = str(manifest.get("audioFile") or "").strip()
    if audio_file_rel.lower().endswith(".wav") and analyze_wav_audio_qc and format_audio_qc_line:
        candidate_wav = manifest_path.parent.parent / audio_file_rel
        if not candidate_wav.is_file() and effects_path:
            candidate_wav = effects_path.parent / Path(audio_file_rel).name
        if candidate_wav.is_file():
            try:
                qc_res = analyze_wav_audio_qc(candidate_wav)
                audio_qc_line = format_audio_qc_line(qc_res)
                audio_qc_status = qc_res.status
            except Exception:
                pass

    warnings: List[str] = []
    if not bgm:
        warnings.append("BGM masih OFF (tidak ada musik latar)")
    if len(sfx_cues) == 0:
        warnings.append("SFX Cues = 0 (presetAutoSfx belum aktif)")
    if video_scenes > 0 and len(active_vid_audio) == 0:
        warnings.append(f"Audio Video MUTED ({video_scenes} klip .mp4 bisu)")
    if pending_blueprints > 0:
        warnings.append(f"{pending_blueprints} blueprint proposedNewPresets belum dirakit")
    if audio_qc_status and audio_qc_status != "OK":
        warnings.append(f"Audio QC: {audio_qc_status}")

    return {
        "title": str(manifest.get("title") or "Storyboard"),
        "width": width,
        "height": height,
        "fps": fps,
        "total_frames": total_frames,
        "total_duration_sec": total_dur,
        "video_scenes": video_scenes,
        "image_scenes": image_scenes,
        "bgm_id": bgm.get("id") if isinstance(bgm, dict) else None,
        "bgm_active_vol": bgm.get("activeVolume") if isinstance(bgm, dict) else None,
        "sfx_count": len(sfx_cues),
        "preset_auto_sfx": preset_auto_sfx,
        "sfx_gain": sfx_gain,
        "video_audio_active_count": len(active_vid_audio),
        "video_audio_vol": vid_vol,
        "subtitle_mode": sub_mode,
        "subtitle_layout": sub_layout,
        "pending_blueprints": pending_blueprints,
        "audio_qc_line": audio_qc_line,
        "audio_qc_status": audio_qc_status,
        "warnings": warnings,
    }


def list_available_bgm_ids(audio_lib_dir: Path) -> List[Tuple[str, str]]:
    """Membaca daftar ID BGM kategori Musik dari `available_assets_index_*.txt`."""
    if not audio_lib_dir.is_dir():
        return []
    index_files = sorted(
        [f for f in audio_lib_dir.iterdir() if f.is_file() and f.name.startswith("available_assets_index_") and f.suffix == ".txt"],
        reverse=True,
    )
    if not index_files:
        return []
    items: List[Tuple[str, str]] = []
    in_main = False
    for raw in index_files[0].read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("[AUDIO_MAIN]"):
            in_main = True
            continue
        if line.startswith("["):
            in_main = False
            continue
        if in_main:
            parts = [p.strip() for p in line.split("|")]
            if len(parts) >= 5 and parts[1].lower() in ("musik", "music", "bgm"):
                items.append((parts[0], parts[4]))
    return items


def update_audio_design_field(effects_path: Path, updates: Dict[str, Any]) -> Dict[str, Any]:
    """Memperbarui blok `audioDesign` di `storyboard_effects.json` secara atomik & aman."""
    data: Dict[str, Any] = {}
    if effects_path.is_file():
        data = json.loads(effects_path.read_text(encoding="utf-8"))
    audio = dict(data.get("audioDesign") or {})
    for k, v in updates.items():
        if v is None:
            audio.pop(k, None)
        else:
            audio[k] = v
    data["audioDesign"] = audio
    tmp = effects_path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(effects_path)
    return data


def run_preflight_gate(
    project_path: Path,
    manifest_path: Path,
    audio_lib_dir: Path,
    target_mode: str,
    is_smoke: bool,
    reprepare_fn: Callable[[], int],
) -> Optional[RenderEtaEstimate]:
    """Menampilkan Pre-Flight Checklist + Spek/ETA + Quick Edit interaktif sebelum render."""
    effects_path = project_path / "storyboard_effects.json"
    hw = detect_local_hardware()

    while True:
        info = inspect_manifest_preflight(manifest_path, effects_path)
        eta_selected = estimate_render_duration(
            info["total_frames"], info["width"], info["height"], info["video_scenes"], hw, target=target_mode, is_smoke=is_smoke
        )
        eta_local = estimate_render_duration(
            info["total_frames"], info["width"], info["height"], info["video_scenes"], hw, target="local", is_smoke=is_smoke
        )
        eta_modal = estimate_render_duration(
            info["total_frames"], info["width"], info["height"], info["video_scenes"], hw, target="modal", is_smoke=is_smoke
        )

        bgm_txt = f"✅ {info['bgm_id']} (vol {info['bgm_active_vol']})" if info["bgm_id"] else "⚠️  OFF (tanpa musik latar)"
        sfx_txt = (
            f"✅ {info['sfx_count']} cues (autoSfx={'ON' if info['preset_auto_sfx'] else 'OFF'}, gain={info['sfx_gain']}x)"
            if info["sfx_count"] > 0
            else "⚠️  0 cues (presetAutoSfx=OFF)"
        )
        if info["video_scenes"] == 0:
            vid_txt = "N/A (0 klip .mp4)"
        elif info["video_audio_active_count"] > 0:
            vid_txt = f"✅ ON ({info['video_audio_active_count']}/{info['video_scenes']} video, vol={info['video_audio_vol']})"
        else:
            vid_txt = f"⚠️  MUTED ({info['video_scenes']} video bisu)"
        bp_txt = "✅ 0 pending" if info["pending_blueprints"] == 0 else f"⚠️  {info['pending_blueprints']} blueprint belum dirakit"

        print("\n====================================================================")
        print(f"🔎 PRE-FLIGHT CHECKLIST SEBELUM RENDER ({'MODAL CLOUD' if target_mode == 'modal' else 'LOKAL'}{' SMOKE' if is_smoke else ''})")
        print("====================================================================")
        print(f"🎬 Proyek       : {info['title']} ({info['width']}x{info['height']} @ {info['fps']} FPS)")
        print(f"⏱️  Durasi Video : {format_duration_human(info['total_duration_sec'])} ({info['total_frames']:,} frames) | {info['video_scenes']} VIDEO + {info['image_scenes']} IMAGE")
        print(f"🎵 BGM          : {bgm_txt}")
        print(f"🔊 SFX Cues     : {sfx_txt}")
        if info.get("audio_qc_line"):
            print(f"🎚️  Audio QC     : {info['audio_qc_line']}")
        print(f"🎞️  Audio Video  : {vid_txt}")
        print(f"💬 Subtitle     : {info['subtitle_mode']} ({info['subtitle_layout']})")
        print(f"💡 Blueprint    : {bp_txt}")
        print("--------------------------------------------------------------------")
        print(f"💻 Spek Lokal   : {hw.cpu_name} ({hw.cpu_cores} threads) | RAM {hw.ram_avail_gb}/{hw.ram_total_gb} GB")
        print(f"🎮 GPU          : {hw.gpu_name}")
        print(f"⏳ Estimasi ETA : Lokal {eta_local.label} (~{eta_local.est_fps} fps) | Modal Cloud {eta_modal.label}")
        print("====================================================================")
        print("  [Enter / y] Lanjutkan Render Sekarang")
        print("  [1] Ubah / Pilih BGM (dari Audio_Library atau OFF)")
        print("  [2] Toggle Auto-SFX Preset (ON/OFF) & atur sfxGain")
        print("  [3] Toggle Audio Video (.mp4 ON/OFF) & atur volume")
        print("  [4] Buka storyboard_effects.json di Antigravity IDE")
        print("  [0] Batal / Kembali ke menu")
        choice = input("Pilihan (default y): ").strip().lower() or "y"

        if choice in ("y", "yes"):
            return eta_selected
        if choice == "0":
            return None
        if choice == "1":
            bgms = list_available_bgm_ids(audio_lib_dir)
            print("\n🎵 Daftar BGM tersedia:")
            print("  [ 0] OFF (Matikan BGM)")
            for idx, (bid, mood) in enumerate(bgms[:15], start=1):
                print(f"  [{idx:>2}] {bid} ({mood})")
            pick = input("Pilih nomor BGM atau ketik ID manual: ").strip()
            if pick == "0" or pick.lower() == "off":
                update_audio_design_field(effects_path, {"bgmId": None})
            elif pick.isdigit() and 1 <= int(pick) <= len(bgms[:15]):
                update_audio_design_field(effects_path, {"bgmId": bgms[int(pick) - 1][0], "bgmActiveVolume": 0.12, "bgmPauseVolume": 0.26})
            elif pick:
                update_audio_design_field(effects_path, {"bgmId": pick, "bgmActiveVolume": 0.12, "bgmPauseVolume": 0.26})
            reprepare_fn()
        elif choice == "2":
            new_auto = not info["preset_auto_sfx"]
            gain_in = input(f"Auto-SFX akan diset {'ON' if new_auto else 'OFF'}. sfxGain (default {info['sfx_gain']}): ").strip()
            try:
                gain_val = float(gain_in) if gain_in else info["sfx_gain"]
            except ValueError:
                gain_val = info["sfx_gain"]
            update_audio_design_field(effects_path, {"presetAutoSfx": new_auto, "sfxGain": gain_val})
            reprepare_fn()
        elif choice == "3":
            en_in = input("Aktifkan Audio Video .mp4? [y/n] (default y): ").strip().lower() or "y"
            enabled = en_in in ("y", "yes", "1", "true")
            vol_in = input("Volume Audio Video 0.0-1.0 (default 0.8): ").strip() if enabled else "0.8"
            try:
                vol_val = max(0.0, min(1.0, float(vol_in) if vol_in else 0.8))
            except ValueError:
                vol_val = 0.8
            update_audio_design_field(effects_path, {"videoAudioEnabled": enabled, "videoAudioVolume": vol_val})
            reprepare_fn()
        elif choice == "4":
            try:
                subprocess.Popen(["antigravity-ide.cmd", str(effects_path)])
            except OSError:
                os.startfile(str(effects_path))  # type: ignore[attr-defined]
            input("Tekan [Enter] setelah selesai menyimpan edit di IDE untuk refresh checklist...")
            reprepare_fn()
