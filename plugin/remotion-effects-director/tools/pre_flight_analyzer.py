"""Pre-flight analyzer untuk plugin remotion-effects-director (Python 3 stdlib murni)."""
import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Set


def _is_video_scene(scene: Dict[str, Any], override_ids: Optional[Set[str]] = None) -> bool:
    sid = str(scene.get("id", "")).upper()
    if override_ids is not None:
        return sid in override_ids
    media_mode = str(scene.get("media_mode") or "").strip().lower()
    video_file = str(scene.get("video_file") or "").strip()
    asset_file = str(scene.get("asset_file") or "").strip().lower()
    return media_mode == "video" or bool(video_file) or asset_file.endswith((".mp4", ".webm", ".mov"))


def _parse_overlay_prefix(raw: Optional[str]) -> Optional[Dict[str, str]]:
    if not raw or not isinstance(raw, str):
        return None
    trimmed = raw.strip()
    m_ov = re.match(r"^OVERLAY\s*[:|]\s*(.+)$", trimmed, re.IGNORECASE)
    if m_ov:
        body = m_ov.group(1).strip()
        paren = re.search(r"\(([^)]+)\)\s*$", body)
        clean = (body[: paren.start()] if paren else body).strip().strip("'\"").strip()
        return {"kind": "OVERLAY", "text": clean, "raw": trimmed}
    m_tg = re.match(r"^TEKS_GAMBAR\s*[:|]\s*(.+)$", trimmed, re.IGNORECASE)
    if m_tg:
        body = m_tg.group(1).strip()
        paren = re.search(r"\(([^)]+)\)\s*$", body)
        clean = (body[: paren.start()] if paren else body).strip().strip("'\"").strip()
        return {"kind": "TEKS_GAMBAR", "text": clean, "raw": trimmed}
    return None


def _detect_teks_gambar_gaps(scenes: List[Dict[str, Any]]) -> List[Dict[str, str]]:
    gaps: List[Dict[str, str]] = []
    for scene in scenes:
        parsed = _parse_overlay_prefix(scene.get("text_overlay"))
        if not parsed or parsed["kind"] != "TEKS_GAMBAR":
            continue
        expected = parsed["text"]
        prompt_lower = str(scene.get("image_prompt") or "").lower()
        tokens = [
            re.sub(r"[^a-z0-9]", "", tok.lower())
            for tok in expected.split()
        ]
        tokens = [t for t in tokens if len(t) >= 2 and t != "vs"]
        matched = expected.lower() in prompt_lower or (
            len(tokens) > 0 and all(t in prompt_lower for t in tokens)
        )
        if not matched:
            gaps.append(
                {
                    "sceneId": str(scene.get("id", "")),
                    "rawTextOverlay": parsed["raw"],
                    "expectedText": expected,
                    "reason": "Teks TEKS_GAMBAR belum tertulis eksplisit di image_prompt",
                }
            )
    return gaps


def _detect_visual_anchors(scenes: List[Dict[str, Any]], video_set: Set[str]) -> List[Dict[str, Any]]:
    anchors: List[Dict[str, Any]] = []
    for scene in scenes:
        sid = str(scene.get("id", ""))
        if not sid or sid.upper() == "COVER" or sid.upper() in video_set:
            continue
        narrative = str(scene.get("narrative") or "")
        parsed = _parse_overlay_prefix(scene.get("text_overlay"))
        overlay_text = parsed["text"] if parsed and parsed["kind"] == "OVERLAY" else ""
        combined = f"{overlay_text} {narrative}".strip()

        candidates: List[str] = []
        if re.search(r"\d{1,2}:\d{2}\s*(?:->|→|-)\s*\d{1,2}:\d{2}", overlay_text):
            candidates.append("clock-flip-card")
        elif re.search(r"\b\d{1,2}:\d{2}\b|\bpukul\s+\w+\s+pagi\b|\bjam\s+\w+", combined, re.IGNORECASE):
            candidates.append("clock-analog-sweep / clock-rolling-digits")
        if re.search(r"\bVS\b|atau\s+keinginan|pilih\s+a", combined, re.IGNORECASE):
            candidates.append("split-comparison")
        if re.search(r"\bdomino\b|beranak\s+pinak|memicu|tidak\s+bekerja\s+sendirian", combined, re.IGNORECASE):
            candidates.append("domino-cascade")
        if re.search(r"\b(?:hari|bulan|tahun|kembali\s+ke)\b", overlay_text, re.IGNORECASE):
            candidates.append("cornerHud / center-time-stamp")
        if re.search(r"\brp\s?\d|\d+\s?(?:ribu|juta|%|°c|liter)\b", combined, re.IGNORECASE):
            candidates.append("big-stat-counter / price-surge-card / lower-left-pill")

        if candidates:
            anchors.append(
                {
                    "sceneId": sid,
                    "suggestedPresets": candidates,
                    "overlayText": overlay_text or None,
                    "narrativeSnippet": narrative[:110],
                }
            )
    return anchors


def analyze_storyboard(
    storyboard: Dict[str, Any],
    whisper: Optional[Dict[str, Any]] = None,
    video_scenes_override: Optional[Set[str]] = None,
) -> Dict[str, Any]:
    """Menganalisis Storyboard JSON dan Whisper transcript menjadi laporan pre-flight terstruktur."""
    scenes = storyboard.get("scenes") or []
    override_upper = {s.upper() for s in video_scenes_override} if video_scenes_override is not None else None

    video_scenes: List[str] = []
    overlays: List[Dict[str, str]] = []
    scene_summaries: List[Dict[str, Any]] = []

    for sc in scenes:
        sid = str(sc.get("id", ""))
        is_vid = _is_video_scene(sc, override_upper)
        if is_vid and sid:
            video_scenes.append(sid)

        parsed = _parse_overlay_prefix(sc.get("text_overlay"))
        if parsed and parsed["kind"] == "OVERLAY":
            overlays.append({"sceneId": sid, "text": parsed["text"], "raw": parsed["raw"]})

        scene_summaries.append(
            {
                "id": sid,
                "isCover": bool(sc.get("is_cover") or sid.upper() == "COVER"),
                "isVideo": is_vid,
                "duration": sc.get("duration"),
                "chapterId": sc.get("chapter_id"),
                "textOverlay": sc.get("text_overlay"),
                "narrative": sc.get("narrative") or "",
            }
        )

    video_set = {v.upper() for v in video_scenes}
    words = (whisper or {}).get("words") or []

    return {
        "title": storyboard.get("title", "Storyboard"),
        "aspect_ratio": storyboard.get("aspect_ratio", "16:9"),
        "total_scenes": len(scenes),
        "video_scenes": video_scenes,
        "whisper_word_count": len(words),
        "whisper_duration_sec": (whisper or {}).get("duration", 0),
        "overlays": overlays,
        "teks_gambar_gaps": _detect_teks_gambar_gaps(scenes),
        "visual_anchors": _detect_visual_anchors(scenes, video_set),
        "scenes": scene_summaries,
    }


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Pre-flight analyzer untuk remotion-effects-director")
    parser.add_argument("--storyboard", required=True, help="Path ke Storyboard_*.json atau remotion_storyboard_lean.txt")
    parser.add_argument("--whisper", help="Path ke whisper_transcript.json")
    parser.add_argument("--video-scenes", help="Daftar ID adegan video fisik dipisah koma (mis. ADEGAN_01,ADEGAN_02)")
    parser.add_argument("--out", help="Opsional path output JSON laporan")
    args = parser.parse_args(argv)

    try:
        from storyboard_loader import load_storyboard_universal
    except ImportError:
        from tools.storyboard_loader import load_storyboard_universal

    sb_data = load_storyboard_universal(args.storyboard)
    wh_data = json.loads(Path(args.whisper).read_text(encoding="utf-8")) if args.whisper else None
    override = (
        {s.strip().upper() for s in args.video_scenes.split(",") if s.strip()}
        if args.video_scenes
        else None
    )

    report = analyze_storyboard(sb_data, wh_data, override)
    src_dir = (sb_data.get("media_inventory") or {}).get("source_dir")
    if src_dir:
        report["source_dir"] = src_dir
    rendered = json.dumps(report, ensure_ascii=False, indent=2)
    if args.out:
        Path(args.out).write_text(rendered, encoding="utf-8")
    else:
        print(rendered)
    return 0


if __name__ == "__main__":
    sys.exit(main())
