"""Entrypoint Modal.com untuk cloud render Remotion (Opsi A Single High-CPU & Opsi B Distributed Chunk)."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import modal

APP_NAME = "intisari-remotion-render"
VOLUME_NAME = "intisari-remotion-render-vol"
VOL_MOUNT = "/vol"
APP_ROOT = "/app"


def _load_local_env(repo_root: Path) -> None:
    """Memuat variabel dari .env lokal ke os.environ hanya jika belum diset (aman di container)."""
    env_path = repo_root / ".env"
    if not env_path.is_file():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


REPO_ROOT = Path(__file__).resolve().parent.parent
if Path(APP_ROOT).as_posix() != REPO_ROOT.as_posix():
    _load_local_env(REPO_ROOT)

app = modal.App(APP_NAME)
volume = modal.Volume.from_name(VOLUME_NAME, create_if_missing=True)

remotion_image = (
    modal.Image.debian_slim(python_version="3.12")
    .run_commands(
        "apt-get update",
        "apt-get install -y --no-install-recommends curl ca-certificates gnupg ffmpeg "
        "libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libxrandr2 libxkbcommon-dev "
        "libxfixes3 libxcomposite1 libxdamage1 libatk-bridge2.0-0 libpango-1.0-0 "
        "libcairo2 libcups2 fonts-dejavu-core fonts-noto-color-emoji "
        "$(apt-cache show libasound2t64 >/dev/null 2>&1 && echo libasound2t64 || echo libasound2)",
        "curl -fsSL https://deb.nodesource.com/setup_22.x | bash -",
        "apt-get install -y --no-install-recommends nodejs",
        "rm -rf /var/lib/apt/lists/*",
    )
    .add_local_file("package.json", f"{APP_ROOT}/package.json", copy=True)
    .add_local_file("package-lock.json", f"{APP_ROOT}/package-lock.json", copy=True)
    .run_commands(f"cd {APP_ROOT} && npm install --no-audit --no-fund && npx remotion browser ensure")
    .add_local_file(
        "public/data/narration_manifest.json",
        f"{APP_ROOT}/public/data/narration_manifest.json",
        copy=True,
    )
    .add_local_dir("src", remote_path=f"{APP_ROOT}/src")
    .add_local_dir("scripts", remote_path=f"{APP_ROOT}/scripts", ignore=["__pycache__", "*.pyc"])
    .add_local_file("remotion.config.ts", f"{APP_ROOT}/remotion.config.ts")
    .add_local_file("tsconfig.json", f"{APP_ROOT}/tsconfig.json")
)


def _run_worker(args: List[str]) -> None:
    cmd = ["node", "--experimental-strip-types", f"{APP_ROOT}/scripts/modal_render_worker.mjs", *args]
    proc = subprocess.run(cmd, cwd=APP_ROOT)
    if proc.returncode != 0:
        raise RuntimeError(f"Worker gagal (exit {proc.returncode}): {' '.join(cmd)}")


@app.function(image=remotion_image, volumes={VOL_MOUNT: volume}, cpu=16, memory=32768, timeout=3600)
def render_single_remote(
    episode_slug: str,
    output_name: str,
    show_subtitles: bool,
    frame_range: Optional[Tuple[int, int]],
) -> str:
    volume.reload()
    ep_public = f"{VOL_MOUNT}/episodes/{episode_slug}/public"
    out_path = f"{VOL_MOUNT}/outputs/{episode_slug}/{output_name}"
    worker_args = [
        "--mode=single",
        f"--public-dir={ep_public}",
        f"--out={out_path}",
        f"--show-subtitles={'true' if show_subtitles else 'false'}",
        "--concurrency=12",
    ]
    if frame_range:
        worker_args.append(f"--frame-range={frame_range[0]}-{frame_range[1]}")
    _run_worker(worker_args)
    volume.commit()
    return f"/outputs/{episode_slug}/{output_name}"


@app.function(image=remotion_image, volumes={VOL_MOUNT: volume}, cpu=8, memory=16384, timeout=900)
def prepare_bundle_remote(episode_slug: str) -> str:
    volume.reload()
    ep_public = f"{VOL_MOUNT}/episodes/{episode_slug}/public"
    ep_work = f"{VOL_MOUNT}/episodes/{episode_slug}/work"
    bundle_dir = f"{ep_work}/_bundle"
    _run_worker(["--mode=bundle", f"--public-dir={ep_public}", f"--bundle-dir={bundle_dir}"])
    volume.commit()
    return bundle_dir


@app.function(image=remotion_image, volumes={VOL_MOUNT: volume}, cpu=8, memory=16384, timeout=1800)
def render_chunk_remote(task: Dict[str, Any]) -> str:
    volume.reload()
    ep_slug = task["episode_slug"]
    idx = task["index"]
    start_f, end_f = task["range"]
    ep_public = f"{VOL_MOUNT}/episodes/{ep_slug}/public"
    ep_work = f"{VOL_MOUNT}/episodes/{ep_slug}/work"
    chunk_out = f"{ep_work}/_chunks/chunk_{idx:03d}.mp4"
    _run_worker([
        "--mode=chunk",
        f"--public-dir={ep_public}",
        f"--bundle-dir={ep_work}/_bundle",
        f"--frame-range={start_f}-{end_f}",
        f"--out={chunk_out}",
        f"--show-subtitles={'true' if task['show_subtitles'] else 'false'}",
        "--concurrency=6",
    ])
    volume.commit()
    return chunk_out


@app.function(image=remotion_image, volumes={VOL_MOUNT: volume}, cpu=8, memory=16384, timeout=1800)
def assemble_chunks_remote(episode_slug: str, chunk_paths: List[str], output_name: str) -> str:
    volume.reload()
    ep_work = f"{VOL_MOUNT}/episodes/{episode_slug}/work"
    concat_txt = Path(f"{ep_work}/_chunks/concat.txt")
    concat_txt.parent.mkdir(parents=True, exist_ok=True)
    concat_txt.write_text("\n".join(f"file '{p}'" for p in chunk_paths), encoding="utf-8")

    out_path = f"{VOL_MOUNT}/outputs/{episode_slug}/{output_name}"
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-f", "concat", "-safe", "0", "-i", str(concat_txt),
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
        out_path,
    ]
    proc = subprocess.run(cmd)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg concat/mux gagal (exit {proc.returncode}).")
    print("✅ Penggabungan FFmpeg (concat + faststart) selesai.")
    volume.commit()
    return f"/outputs/{episode_slug}/{output_name}"


def _build_local_job_spec(
    mode: str,
    chunks: int,
    smoke: bool,
    frames: str,
    no_subtitles: bool,
) -> Dict[str, Any]:
    cmd = [
        "node", "--experimental-strip-types",
        str(REPO_ROOT / "scripts" / "modal_render_worker.mjs"),
        "--mode=plan",
        f"--manifest={REPO_ROOT / 'public' / 'data' / 'storyboard_manifest.json'}",
        f"--render-mode={mode}",
        f"--chunks={chunks}",
    ]
    if smoke:
        cmd.append("--smoke")
    if frames:
        cmd.append(f"--frames={frames}")
    if no_subtitles:
        cmd.append("--no-subtitles")
    res = subprocess.run(cmd, cwd=REPO_ROOT, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(res.stderr or res.stdout or "Gagal membaca job spec lokal.")
    return json.loads(res.stdout.strip())


def _collect_upload_pairs(job: Dict[str, Any]) -> Tuple[List[Tuple[Path, str]], int]:
    slug = job["episodeSlug"]
    pairs: List[Tuple[Path, str]] = [
        (REPO_ROOT / "public" / "data" / "storyboard_manifest.json", f"/episodes/{slug}/public/data/storyboard_manifest.json")
    ]
    sb_dir = REPO_ROOT / "public" / "storyboard"
    for rel in job["assets"]["storyboardFiles"]:
        local_f = sb_dir / rel
        if not local_f.is_file():
            raise FileNotFoundError(f"Aset storyboard hilang: {local_f}")
        pairs.append((local_f, f"/episodes/{slug}/public/storyboard/{rel}"))

    al_dir = REPO_ROOT / "public" / "audio-library"
    for rel in job["assets"]["audioLibraryFiles"]:
        local_f = al_dir / rel
        if not local_f.is_file():
            raise FileNotFoundError(f"Aset audio-library hilang: {local_f}")
        pairs.append((local_f, f"/episodes/{slug}/public/audio-library/{rel}"))

    total_bytes = sum(src.stat().st_size for src, _ in pairs)
    return pairs, total_bytes


def _sync_episode_to_volume(slug: str, pairs: List[Tuple[Path, str]], force_upload: bool) -> int:
    existing_sizes: Dict[str, int] = {}
    if not force_upload:
        try:
            for entry in volume.listdir(f"/episodes/{slug}/public", recursive=True):
                norm = "/" + entry.path.lstrip("/")
                existing_sizes[norm] = entry.size
        except Exception:
            existing_sizes = {}

    to_upload: List[Tuple[Path, str]] = []
    for src, remote_p in pairs:
        if remote_p.endswith("storyboard_manifest.json") or existing_sizes.get(remote_p) != src.stat().st_size:
            to_upload.append((src, remote_p))

    if not to_upload:
        print("☁️  Seluruh aset episode sudah sinkron di Modal Volume (0 MB upload).")
        return 0

    with volume.batch_upload(force=True) as batch:
        for src, remote_p in to_upload:
            batch.put_file(str(src), remote_p)
    return len(to_upload)


def _download_from_volume(remote_vol_path: str, local_dest: Path) -> None:
    local_dest.parent.mkdir(parents=True, exist_ok=True)
    with local_dest.open("wb") as fh:
        for chunk in volume.read_file(remote_vol_path):
            fh.write(chunk)


def execute_modal_job(
    mode: str = "distributed",
    chunks: int = 12,
    smoke: bool = False,
    frames: str = "",
    no_subtitles: bool = False,
    force_upload: bool = False,
    dry_run: bool = False,
) -> None:
    job = _build_local_job_spec(mode, chunks, smoke, frames, no_subtitles)
    pairs, total_bytes = _collect_upload_pairs(job)
    total_mb = total_bytes / (1024 * 1024)

    print("====================================================")
    print(f"☁️  MODAL CLOUD RENDER SPEC ({job['mode'].upper()})")
    print(f"🎬 Episode   : {job['title']} ({job['episodeSlug']})")
    print(f"🎞️  Frames    : {job['totalFrames']} | Chunks: {len(job['chunks'])}")
    print(f"📦 Payload   : {len(pairs)} berkas ({total_mb:.2f} MB)")
    print(f"📁 Output MP4: {REPO_ROOT / 'out' / job['outputFileName']}")
    print("====================================================")

    if dry_run:
        print("🧪 Dry-run selesai (0 panggilan ke server Modal).")
        return

    t0 = time.time()
    uploaded = _sync_episode_to_volume(job["episodeSlug"], pairs, force_upload)
    print(f"📤 Upload selesai ({uploaded} berkas diperbarui) dalam {time.time() - t0:.1f}s.")

    fr = tuple(job["frameRange"]) if job["frameRange"] else None
    if job["mode"] == "single":
        remote_out = render_single_remote.remote(
            job["episodeSlug"], job["outputFileName"], job["showSubtitles"], fr
        )
    else:
        print("📦 Menyiapkan Webpack bundle di Modal...")
        prepare_bundle_remote.remote(job["episodeSlug"])
        tasks = [
            {
                "episode_slug": job["episodeSlug"],
                "index": idx,
                "range": rng,
                "show_subtitles": job["showSubtitles"],
            }
            for idx, rng in enumerate(job["chunks"])
        ]
        print(f"⚡ Merender {len(tasks)} chunk paralel via Function.map()...")
        chunk_paths = list(render_chunk_remote.map(tasks))
        print("🎬 Menggabungkan seluruh chunk + audio via FFmpeg...")
        remote_out = assemble_chunks_remote.remote(job["episodeSlug"], chunk_paths, job["outputFileName"])

    local_out = REPO_ROOT / "out" / job["outputFileName"]
    print(f"⬇️  Mengunduh hasil dari {remote_out}...")
    _download_from_volume(remote_out, local_out)
    size_mb = local_out.stat().st_size / (1024 * 1024)
    print(f"🎉 SELESAI dalam {time.time() - t0:.1f}s -> {local_out} ({size_mb:.2f} MB)")


@app.local_entrypoint()
def main(
    mode: str = "distributed",
    chunks: int = 12,
    smoke: bool = False,
    frames: str = "",
    no_subtitles: bool = False,
    force_upload: bool = False,
    dry_run: bool = False,
) -> None:
    execute_modal_job(mode, chunks, smoke, frames, no_subtitles, force_upload, dry_run)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Modal Cloud Render Planner & Dry-Run")
    parser.add_argument("--mode", default="distributed", choices=["distributed", "single"])
    parser.add_argument("--chunks", type=int, default=12)
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--frames", default="")
    parser.add_argument("--no-subtitles", action="store_true")
    parser.add_argument("--force-upload", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    ns = parser.parse_args()
    if not ns.dry_run:
        print("Gunakan '.\\scripts\\modal.ps1 run scripts/modal_render.py' untuk eksekusi cloud, atau tambah '--dry-run'.")
        sys.exit(2)
    execute_modal_job(ns.mode, ns.chunks, ns.smoke, ns.frames, ns.no_subtitles, ns.force_upload, True)
