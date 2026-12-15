#!/usr/bin/env python3
"""
Interactive Studio Launcher untuk `intisari-remotion-studio` (Python 3 stdlib murni).
Memindai folder proyek intisariShortMovie, menandai proyek yang siap Remotion & proyek aktif,
lalu menjalankan prepare / Remotion Studio / Modal Cloud Render / Lokal Render dengan 1 angka.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import List, Optional, Sequence

try:
    from studio_preflight import format_duration_human, run_preflight_gate
except ImportError:
    from scripts.studio_preflight import format_duration_human, run_preflight_gate

REPO_ROOT = Path(__file__).resolve().parent.parent


def _load_local_dotenv(env_path: Path) -> None:
    """Memuat variabel lingkungan opsional dari .env lokal tanpa menimpa env OS aktif."""
    if not env_path.is_file():
        return
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and val and key not in os.environ:
                os.environ[key] = val
    except OSError:
        pass


_load_local_dotenv(REPO_ROOT / ".env")

DEFAULT_PROJECTS_DIR = Path(
    os.environ.get("REMOTION_PROJECTS_DIR", str(REPO_ROOT / "examples"))
)
DEFAULT_DOWNLOADS_DIR = Path(
    os.environ.get("REMOTION_DOWNLOADS_DIR", str(Path.home() / "Downloads"))
)

IGNORED_DIR_NAMES = {
    "app_data",
    "capcut drafts",
    "videos",
    "transkrip",
    "out",
    "__pycache__",
}

NON_STORYBOARD_JSONS = {
    "storyboard_effects.json",
    "whisper_transcript.json",
    "scene_timestamps.json",
    "gemini_analysis_cache.json",
    "project_meta.json",
}


@dataclass
class RemotionProjectEntry:
    name: str
    path: Path
    has_storyboard_json: bool
    has_audio: bool
    has_effects: bool
    has_whisper: bool
    preset_count: int
    pending_proposed_count: int
    is_active: bool
    updated_ts: float

    @property
    def is_ready_remotion(self) -> bool:
        return self.has_storyboard_json and self.has_audio and self.has_effects


def _resolve_active_source_dir(repo_root: Path = REPO_ROOT) -> Optional[Path]:
    junction = repo_root / "public" / "storyboard"
    if not junction.exists():
        return None
    try:
        return junction.resolve()
    except OSError:
        return None


def _inspect_effects_file(effects_path: Path) -> tuple[int, int]:
    try:
        data = json.loads(effects_path.read_text(encoding="utf-8"))
    except Exception:
        return (0, 0)
    if not isinstance(data, dict):
        return (0, 0)
    hero = 1 if (isinstance(data.get("heroHook"), dict) and data["heroHook"].get("style") not in (None, "none")) else 0
    presets = (
        hero
        + len(data.get("scenePresets") or [])
        + len(data.get("dossierCards") or [])
        + len(data.get("quoteCards") or [])
    )
    pending = len(data.get("proposedNewPresets") or [])
    return (presets, pending)


def scan_remotion_projects(
    projects_dir: Path,
    active_dir: Optional[Path] = None,
) -> List[RemotionProjectEntry]:
    """Memindai direktori induk episode dan mengelompokkan proyek yang valid untuk Remotion."""
    if not projects_dir.is_dir():
        return []

    active_norm = str(active_dir).lower() if active_dir else ""
    results: List[RemotionProjectEntry] = []

    for child in projects_dir.iterdir():
        if not child.is_dir():
            continue
        if child.name.lower() in IGNORED_DIR_NAMES or child.name.startswith("."):
            continue

        try:
            files = [f for f in child.iterdir() if f.is_file()]
        except OSError:
            continue

        file_names_lower = {f.name.lower() for f in files}
        has_story_json = any(
            f.suffix.lower() == ".json" and f.name.lower() not in NON_STORYBOARD_JSONS
            for f in files
        )
        has_audio = any(f.suffix.lower() in (".wav", ".mp3") for f in files)
        has_effects = "storyboard_effects.json" in file_names_lower
        has_whisper = "whisper_transcript.json" in file_names_lower

        if not (has_story_json and has_audio):
            continue

        preset_count, pending_count = (
            _inspect_effects_file(child / "storyboard_effects.json") if has_effects else (0, 0)
        )
        try:
            resolved_str = str(child.resolve()).lower()
        except OSError:
            resolved_str = str(child).lower()

        results.append(
            RemotionProjectEntry(
                name=child.name,
                path=child,
                has_storyboard_json=has_story_json,
                has_audio=has_audio,
                has_effects=has_effects,
                has_whisper=has_whisper,
                preset_count=preset_count,
                pending_proposed_count=pending_count,
                is_active=bool(active_norm and resolved_str == active_norm),
                updated_ts=child.stat().st_mtime,
            )
        )

    results.sort(key=lambda e: (not e.is_ready_remotion, -e.updated_ts))
    return results


def _format_row(idx: int, item: RemotionProjectEntry) -> str:
    status = "SIAP  " if item.is_ready_remotion else "MENTAH"
    icon = "✅" if item.is_ready_remotion else "🟡"
    active_mark = " ★ AKTIF" if item.is_active else ""
    preset_info = f"{item.preset_count} preset" if item.has_effects else "tanpa effects"
    pending_info = f" ⚠️ +{item.pending_proposed_count} blueprint" if item.pending_proposed_count > 0 else ""
    dt = datetime.fromtimestamp(item.updated_ts).strftime("%d %b %H:%M")
    return f"  [{idx:>2}] {icon} {status} | {item.name} ({preset_info}{pending_info} · {dt}){active_mark}"


def _run_cmd(cmd: Sequence[str]) -> int:
    print(f"\n▶ Menjalankan: {' '.join(cmd)}\n")
    proc = subprocess.run(list(cmd), cwd=str(REPO_ROOT))
    return proc.returncode


def _run_npm(args: Sequence[str]) -> int:
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    return _run_cmd([npm_cmd, *args])


def _run_node_script(script_rel: str, args: Sequence[str] = ()) -> int:
    """Memanggil binary `node` langsung (bypass cmd.exe) agar path berkarakter `&`, `(`, `)`, spasi 100% aman."""
    script_path = str(REPO_ROOT / script_rel)
    return _run_cmd(["node", "--experimental-strip-types", script_path, *args])


def _run_tdd_gatekeeper() -> int:
    """Menjalankan TDD Gatekeeper secara ringkas (1 baris saat lulus; muntahkan log penuh saat gagal)."""
    t0 = time.monotonic()
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    proc = subprocess.run([npm_cmd, "test"], cwd=str(REPO_ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace")
    elapsed = time.monotonic() - t0
    if proc.returncode != 0:
        print("❌ TDD Gatekeeper GAGAL! Render dibatalkan secara paksa (Fail-Fast):")
        if proc.stdout:
            print(proc.stdout)
        if proc.stderr:
            print(proc.stderr)
        return proc.returncode
    m_pass = re.search(r"pass\s+(\d+)", proc.stdout or "")
    passed = m_pass.group(1) if m_pass else "semua"
    print(f"✅ TDD Gatekeeper : {passed} unit test lulus ({elapsed:.1f}s)")
    return 0


def build_action_commands(project_path: Path, action: str, repo_root: Path = REPO_ROOT) -> List[List[str]]:
    """Menyusun urutan perintah aman (tanpa melewati npm.cmd untuk argumen path bersimbol `&`)."""
    src = str(project_path)
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    prepare_cmd = ["node", "--experimental-strip-types", str(repo_root / "scripts" / "prepare_storyboard.mjs"), "--source", src]
    modal_cmd = ["node", "--experimental-strip-types", str(repo_root / "scripts" / "render_modal_cli.mjs")]
    local_render_cmd = ["node", "--experimental-strip-types", str(repo_root / "scripts" / "render_storyboard.mjs")]

    if action == "1":
        return [prepare_cmd, [npm_cmd, "run", "start"]]
    if action == "2":
        return [prepare_cmd]
    if action == "3":
        return [[*modal_cmd, src]]
    if action == "4":
        return [[*modal_cmd, "--smoke", src]]
    if action == "5":
        return [local_render_cmd]
    return []


def _dispatch_action(project: RemotionProjectEntry, action: str) -> int:
    commands = build_action_commands(project.path, action, REPO_ROOT)
    if not commands:
        print("❌ Pilihan aksi tidak dikenal.")
        return 1

    # Untuk aksi render (3=Modal, 4=Modal Smoke, 5=Lokal), jalankan Prepare + TDD Ringkas + Pre-Flight Gate + Stopwatch
    if action in ("3", "4", "5"):
        prepare_cmd = ["node", "--experimental-strip-types", str(REPO_ROOT / "scripts" / "prepare_storyboard.mjs"), "--source", str(project.path)]

        def _reprepare() -> int:
            proc = subprocess.run(prepare_cmd, cwd=str(REPO_ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace")
            if proc.returncode != 0:
                print(proc.stdout or "")
                print(proc.stderr or "")
            return proc.returncode

        if _reprepare() != 0:
            return 1
        if _run_tdd_gatekeeper() != 0:
            return 1

        audio_lib_dir = project.path.parent / "app_data" / "Audio_Library"
        manifest_path = REPO_ROOT / "public" / "data" / "storyboard_manifest.json"
        target_mode = "local" if action == "5" else "modal"
        is_smoke = action == "4"
        eta = run_preflight_gate(project.path, manifest_path, audio_lib_dir, target_mode, is_smoke, _reprepare)
        if eta is None:
            print("⏹️  Render dibatalkan oleh pengguna.")
            return 0

        t_start = time.monotonic()
        for cmd in commands:
            rc = _run_cmd(cmd)
            if rc != 0:
                return rc
        elapsed_sec = time.monotonic() - t_start
        print("\n====================================================================")
        print(f"⏱️  Waktu Render Aktual : {format_duration_human(elapsed_sec)} (Estimasi awal: {eta.label})")
        print("====================================================================")
        return 0

    for cmd in commands:
        rc = _run_cmd(cmd)
        if rc != 0:
            return rc
    return 0


def _find_recent_preset_bundles(downloads_dir: Path = DEFAULT_DOWNLOADS_DIR, limit: int = 5) -> List[Path]:
    """Memindai file ZIP preset bundle terbaru di folder Downloads."""
    if not downloads_dir.exists():
        return []
    candidates = [
        p
        for p in downloads_dir.iterdir()
        if p.is_file()
        and p.suffix.lower() == ".zip"
        and any(tok in p.name.lower() for tok in ("remotion_bundle", "preset", "remotion-preset"))
    ]
    candidates.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return candidates[:limit]


def _run_install_preset_bundle_interactive(projects_dir: Path) -> None:
    """Menu interaktif memasang preset baru (.zip / folder) hasil Gemini Web / Claude Web."""
    bundles = _find_recent_preset_bundles()
    print("\n====================================================================")
    print("📦 INSTALL PRESET BUNDLE (.ZIP / FOLDER) DARI GEMINI / CLAUDE WEB")
    print("====================================================================")
    if bundles:
        print("  File ZIP terbaru terdeteksi di Downloads:")
        for idx, b in enumerate(bundles, start=1):
            kb = b.stat().st_size / 1024.0
            print(f"   [{idx}] {b.name} ({kb:.1f} KB)")
    else:
        print("  (Belum ada file *_remotion_bundle.zip terdeteksi di Downloads.)")
    print("   [m] Ketik path file .zip atau folder secara manual")
    print("   [0] Batal / kembali")

    raw = input("Pilih nomor / [m] manual / [0] batal: ").strip()
    if not raw or raw == "0":
        return

    target_path = ""
    if raw.lower() == "m":
        target_path = input("Masukkan path absolut file .zip atau folder: ").strip().strip('"')
    elif raw.isdigit() and 1 <= int(raw) <= len(bundles):
        target_path = str(bundles[int(raw) - 1])
    else:
        print("⚠️ Pilihan tidak valid.")
        return

    if not target_path or not Path(target_path).exists():
        print(f"❌ Path tidak ditemukan: {target_path}")
        return

    cmd = [
        "node",
        "--experimental-strip-types",
        str(REPO_ROOT / "scripts" / "install_preset_bundle.mjs"),
        "--from",
        target_path,
    ]
    _run_cmd(cmd)


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Interactive Launcher Proyek Remotion")
    parser.add_argument("--dir", type=Path, default=DEFAULT_PROJECTS_DIR, help="Folder induk proyek episode")
    parser.add_argument("--list", action="store_true", help="Tampilkan daftar proyek saja lalu keluar")
    parser.add_argument("--all", action="store_true", help="Sertakan proyek mentah (belum ada storyboard_effects.json)")
    args = parser.parse_args(argv)

    active_dir = _resolve_active_source_dir()
    all_projects = scan_remotion_projects(args.dir, active_dir)
    show_all = args.all

    while True:
        visible = all_projects if show_all else [p for p in all_projects if p.is_ready_remotion]
        print("\n====================================================================")
        print("🎬 INTISARI REMOTION STUDIO LAUNCHER")
        print(f"📁 Folder: {args.dir}")
        print("====================================================================")
        if not visible:
            print("  (Tidak ada proyek siap Remotion ditemukan. Tekan [a] untuk lihat semua.)")
        else:
            for idx, item in enumerate(visible, start=1):
                print(_format_row(idx, item))
        print("--------------------------------------------------------------------")

        if args.list:
            return 0

        toggle_label = "[r] hanya siap Remotion" if show_all else "[a] tampilkan juga proyek mentah"
        choice = input(f"Pilih nomor (1-{len(visible)}), {toggle_label}, [i] install preset ZIP, [q] keluar: ").strip().lower()
        if choice == "q":
            return 0
        if choice == "i":
            _run_install_preset_bundle_interactive(args.dir)
            all_projects = scan_remotion_projects(args.dir, active_dir)
            continue
        if choice == "a":
            show_all = True
            continue
        if choice == "r":
            show_all = False
            continue
        if not choice.isdigit() or not (1 <= int(choice) <= len(visible)):
            print("⚠️ Nomor tidak valid, coba lagi.")
            continue

        selected = visible[int(choice) - 1]
        print(f"\n📌 Proyek terpilih: {selected.name}")
        print("  [1] Prepare + Buka Remotion Studio (Recommended)")
        print("  [2] Prepare saja (jika Studio sudah terbuka, tinggal refresh)")
        print("  [3] Render Cloud Modal.com (serverless auto-start & auto-stop)")
        print("  [4] Smoke Test Cloud Modal.com (60 frame cepat)")
        print("  [5] Prepare + Render Lokal MP4 Penuh")
        print("  [0] Kembali ke daftar proyek")
        act = input("Pilih aksi (1-5, default 1): ").strip() or "1"
        if act == "0":
            continue
        return _dispatch_action(selected, act)


if __name__ == "__main__":
    sys.exit(main())
