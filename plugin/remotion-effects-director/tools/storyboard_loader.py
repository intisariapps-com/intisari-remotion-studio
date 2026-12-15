#!/usr/bin/env python3
"""
Loader universal storyboard untuk remotion-effects-director (v1.6.0).
Mendukung baik Storyboard_*.json maupun remotion_storyboard_lean.txt (v1/v2)
sehingga pre_flight_analyzer.py & effects_validator.py bekerja mulus pada kedua format.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List


_TIME_RANGE_RE = re.compile(r"^(\d+(?:\.\d+)?)s-(\d+(?:\.\d+)?)s$", re.IGNORECASE)
_VIDEO_TAG_RE = re.compile(r"^VIDEO:([^\s(]+)(?:\s*\((\d+(?:\.\d+)?)s\))?$", re.IGNORECASE)
_IMAGE_TAG_RE = re.compile(r"^IMAGE:(.+)$", re.IGNORECASE)
_OVERLAY_TAG_RE = re.compile(r'^OVERLAY:"(.*)"$', re.IGNORECASE)
_IN_IMAGE_TAG_RE = re.compile(r'^IN_IMAGE_TEXT:"(.*)"$', re.IGNORECASE)
_HEADLINE_TAG_RE = re.compile(r'^HEADLINE:"(.*)"$', re.IGNORECASE)


def parse_remotion_lean_txt(text: str) -> Dict[str, Any]:
    """Mengonversi remotion_storyboard_lean.txt (v1/v2) menjadi dict storyboard standar."""
    lines = text.splitlines()
    title = ""
    aspect_ratio = "16:9"
    visual_reference = ""
    palette_lock = ""
    source_dir = ""
    character_tags: List[str] = []
    verified_videos: List[str] = []
    audio_file = None
    audio_duration_sec = None
    has_whisper = False
    whisper_word_count = 0

    scenes: List[Dict[str, Any]] = []
    current: Dict[str, Any] | None = None
    in_scenes = False

    for raw_line in lines:
        line = raw_line.strip()
        if not line:
            continue

        if line.startswith("# REMOTION EDITORIAL LEAN"):
            if "|" in line:
                title = line.split("|", 1)[1].strip()
            continue

        if not in_scenes:
            if line == "[SCENES]":
                in_scenes = True
                continue
            if line.startswith("SOURCE_DIR:"):
                source_dir = line.split(":", 1)[1].strip()
                continue
            if line.startswith("ASPECT:") or "MODE:" in line:
                for seg in [p.strip() for p in line.split("|")]:
                    if seg.startswith("ASPECT:"):
                        aspect_ratio = seg.split(":", 1)[1].strip()
                    elif seg.startswith("AUDIO:"):
                        aud = seg.split(":", 1)[1].strip()
                        if aud and aud.upper() != "NONE":
                            m_aud = re.match(r"^(.*?)\s*\((\d+(?:\.\d+)?)s\)$", aud)
                            if m_aud:
                                audio_file = m_aud.group(1).strip()
                                audio_duration_sec = float(m_aud.group(2))
                            else:
                                audio_file = aud
                    elif seg.startswith("WHISPER:"):
                        wh = seg.split(":", 1)[1].strip()
                        has_whisper = wh.upper().startswith("YES")
                        m_wc = re.search(r"(\d+)\s+words", wh, re.IGNORECASE)
                        if m_wc:
                            whisper_word_count = int(m_wc.group(1))
                continue
            if line.startswith("STYLE:") or line.startswith("PALETTE:"):
                for seg in [p.strip() for p in line.split("|")]:
                    if seg.startswith("STYLE:"):
                        visual_reference = seg.split(":", 1)[1].strip()
                    elif seg.startswith("PALETTE:"):
                        palette_lock = seg.split(":", 1)[1].strip()
                continue
            if line.startswith("CHARACTER_TAGS:"):
                raw_chars = line.split(":", 1)[1].split("(")[0].strip()
                character_tags = [c.strip() for c in raw_chars.split(",") if c.strip()]
                continue
            if line.startswith("VERIFIED_VIDEOS:"):
                raw_vids = line.split(":", 1)[1].strip()
                for item in raw_vids.split(","):
                    stem = Path(item.strip().split(" ")[0]).stem
                    if stem:
                        verified_videos.append(stem.upper())
                continue
            continue

        # Parsing blok [SCENES]
        if line.startswith("===") and line.endswith("==="):
            if current is not None:
                scenes.append(current)
            inner = line.strip("=").strip()
            parts = [p.strip() for p in inner.split("|") if p.strip()]
            sc_id = parts[0] if parts else f"ADEGAN_{len(scenes) + 1:02d}"
            current = {
                "id": sc_id,
                "is_cover": sc_id.upper() == "COVER",
                "narrative": "",
                "image_prompt": "",
                "media_mode": "still",
                "has_physical_video": False,
                "actual_video_duration": None,
                "has_physical_image": False,
                "text_overlay": None,
                "editing_notes": "",
            }
            for token in parts[1:]:
                m_t = _TIME_RANGE_RE.match(token)
                if m_t:
                    st, en = float(m_t.group(1)), float(m_t.group(2))
                    current["start"] = st
                    current["end"] = en
                    current["duration"] = round(max(0.0, en - st), 3)
                    current["timing"] = {"start": st, "end": en}
                    continue
                m_v = _VIDEO_TAG_RE.match(token)
                if m_v:
                    vfile = m_v.group(1).strip()
                    vdur = float(m_v.group(2)) if m_v.group(2) else None
                    current["media_mode"] = "video"
                    current["has_physical_video"] = True
                    current["actual_video_duration"] = vdur
                    current["asset_file"] = vfile
                    current["video_file"] = vfile
                    stem = Path(vfile).stem.upper()
                    if stem and stem not in verified_videos:
                        verified_videos.append(stem)
                    continue
                m_i = _IMAGE_TAG_RE.match(token)
                if m_i:
                    current["has_physical_image"] = True
                    current["asset_file"] = m_i.group(1).strip()
                    continue
                m_ov = _OVERLAY_TAG_RE.match(token)
                if m_ov:
                    current["text_overlay"] = f"OVERLAY: {m_ov.group(1).strip()}"
                    continue
                m_in = _IN_IMAGE_TAG_RE.match(token) or _HEADLINE_TAG_RE.match(token)
                if m_in:
                    txt = m_in.group(1).strip()
                    if not current["text_overlay"]:
                        current["text_overlay"] = f"TEKS_GAMBAR: {txt}"
                    current["headline"] = txt
                    current["editorial_text"] = [{"text": txt, "render_mode": "in_image"}]
                    continue
            continue

        if current is None:
            continue
        if line.startswith("NARASI:"):
            current["narrative"] = line.split(":", 1)[1].strip()
        elif line.startswith("VISUAL:"):
            current["image_prompt"] = line.split(":", 1)[1].strip()
        elif line.startswith("EDITING:"):
            current["editing_notes"] = line.split(":", 1)[1].strip()

    if current is not None:
        scenes.append(current)

    return {
        "title": title or "Storyboard Episode",
        "aspect_ratio": aspect_ratio,
        "visual_reference": visual_reference,
        "palette_lock": palette_lock,
        "character_tags": character_tags,
        "scenes": scenes,
        "media_inventory": {
            "source_dir": source_dir,
            "verified_videos": verified_videos,
            "total_videos": len(verified_videos),
            "total_images": sum(1 for s in scenes if s.get("has_physical_image")),
            "audio_file": audio_file,
            "audio_duration_sec": audio_duration_sec,
            "has_whisper_transcript": has_whisper,
            "whisper_word_count": whisper_word_count,
        },
    }


def load_storyboard_universal(path: str | Path) -> Dict[str, Any]:
    """Membaca Storyboard_*.json maupun remotion_storyboard_lean.txt secara otomatis."""
    p = Path(path)
    raw = p.read_text(encoding="utf-8")
    stripped = raw.lstrip()
    if stripped.startswith("{") or stripped.startswith("["):
        return json.loads(raw)
    return parse_remotion_lean_txt(raw)
