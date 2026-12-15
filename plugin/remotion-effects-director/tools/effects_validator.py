"""Gatekeeper validator untuk storyboard_effects.json (Python 3 stdlib murni)."""
import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

OFFICIAL_PRESETS: Set[str] = {
    "hero-hook-title",
    "chapter-title-card",
    "chapter-corner-stamp",
    "kinetic-center-title",
    "split-dossier",
    "split-quote",
    "split-stat-quote",
    "split-feed",
    "split-comparison",
    "chat-message-thread",
    "split-checklist",
    "split-before-after-wipe",
    "newspaper-highlight",
    "corner-glass-checklist",
    "timeline-tracker",
    "breaking-news-chyron",
    "evidence-board-strings",
    "big-stat-counter",
    "split-metric-bars",
    "price-surge-card",
    "survival-hud-bars",
    "domino-cascade",
    "funnel-drop-viz",
    "payslip-deduction-card",
    "milestone-ladder-climb",
    "risk-gauge-needle",
    "elevator-dispatch-router",
    "callout-spotlight",
    "map-pin-flyover",
    "clock-flip-card",
    "clock-analog-sweep",
    "clock-radial-arc",
    "clock-subway-led",
    "clock-rolling-digits",
    "clock-cctv-rec",
    "atmospheric-curtain-opacity",
    "dual-sensor-attenuation",
}

OFFICIAL_CATEGORIES: Set[str] = {
    "hook",
    "split-screen",
    "editorial",
    "data-viz",
    "map-callout",
    "clock-time",
}

OVERLAY_VARIANTS: Set[str] = {
    "center-editorial-title",
    "center-time-stamp",
    "center-kinetic-split",
    "center-alert-impact",
    "lower-third-editorial",
    "top-pill",
}

VALID_DISPLAY_MODES: Set[str] = {
    "fullscreen",
    "split-left-media",
    "floating-card",
}

VALID_VISUAL_SIGNATURES: Set[str] = {
    "editorial-clean",
    "fullbleed-scrim",
    "tilted-storycard",
}

VALID_PACING_PROFILES: Set[str] = {
    "cinematic-breath",
    "balanced-explainer",
    "high-retention-pulse",
}

SUPPORTED_ICON_TOKENS: Set[str] = {
    # 33 Token SVG Resmi (<SceneIcon /> di Engine)
    "file-text",
    "image",
    "shield",
    "shield-check",
    "badge-check",
    "calendar",
    "ruler",
    "eye-off",
    "briefcase",
    "search-check",
    "piggy-bank",
    "message-square",
    "backpack",
    "compass",
    "wrench",
    "graduation-cap",
    "clock",
    "factory",
    "coffee",
    "wallet",
    "coins",
    "alert-triangle",
    "trending-up",
    "check",
    "x",
    "zap",
    "droplet",
    "flame",
    "truck",
    "home",
    "users",
    "phone",
    "lock",
    # 13 Alias Resmi
    "document",
    "doc",
    "photo",
    "picture",
    "warning",
    "alert",
    "money",
    "cash",
    "graduate",
    "time",
    "work",
    "chat",
    "message",
}


def _validate_icon(label: str, icon_val: Any, errors: List[str]) -> None:
    if not isinstance(icon_val, str) or not icon_val.strip():
        errors.append(f"[{label}] ikon tidak boleh kosong.")
        return
    s = icon_val.strip()
    if any(ord(c) > 127 for c in s):
        return
    if s.lower() not in SUPPORTED_ICON_TOKENS:
        errors.append(
            f"[{label}] token ikon tidak dikenal: '{s}' (gunakan emoji Unicode atau token kebab-case resmi di SUPPORTED_ICON_TOKENS)."
        )

INDO_NUMBER_REPLACEMENTS: List[Tuple[re.Pattern, str]] = [
    (re.compile(r"\bempat ratus dua puluh\b", re.I), "420"),
    (re.compile(r"\bseratus delapan puluh\b", re.I), "180"),
    (re.compile(r"\bdua ratus\b", re.I), "200"),
    (re.compile(r"\blima puluh\b", re.I), "50"),
    (re.compile(r"\btiga puluh empat\b", re.I), "34"),
    (re.compile(r"\btiga puluh\b", re.I), "30"),
    (re.compile(r"\bdua puluh lima\b", re.I), "25"),
    (re.compile(r"\bdua puluh enam\b", re.I), "26"),
    (re.compile(r"\bdua puluh\b", re.I), "20"),
    (re.compile(r"\bdelapan belas\b", re.I), "18"),
    (re.compile(r"\blima belas\b", re.I), "15"),
    (re.compile(r"\bsepuluh\b", re.I), "10"),
    (re.compile(r"\bdelapan\b", re.I), "8"),
    (re.compile(r"\btujuh\b", re.I), "7"),
    (re.compile(r"\benam\b", re.I), "6"),
    (re.compile(r"\blima\b", re.I), "5"),
    (re.compile(r"\bempat\b", re.I), "4"),
    (re.compile(r"\btiga\b", re.I), "3"),
    (re.compile(r"\bdua\b", re.I), "2"),
    (re.compile(r"\bsatu\b", re.I), "1"),
]


def _normalize_phrase(text: str) -> str:
    out = text.lower()
    for pat, digit in INDO_NUMBER_REPLACEMENTS:
        out = pat.sub(digit, out)
    return out


def _normalize_token(text: str) -> str:
    return re.sub(r"[^a-z0-9]", "", text.lower())


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    dp = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        prev = i - 1
        dp[0] = i
        for j, cb in enumerate(b, start=1):
            temp = dp[j]
            cost = 0 if ca == cb else 1
            dp[j] = min(dp[j] + 1, dp[j - 1] + 1, prev + cost)
            prev = temp
    return dp[-1]


def _tokens_fuzzy_match(whisper_tok: str, target_tok: str) -> bool:
    if not whisper_tok or not target_tok:
        return False
    if whisper_tok == target_tok:
        return True
    if len(target_tok) >= 4 and (whisper_tok.startswith(target_tok) or target_tok.startswith(whisper_tok)):
        return True
    if len(target_tok) >= 5 and len(whisper_tok) >= 5:
        max_dist = 2 if len(target_tok) >= 6 else 1
        return _levenshtein(whisper_tok, target_tok) <= max_dist
    return False


def _match_cue_in_words(words: List[Dict[str, Any]], start_f: int, end_f: int, keyword: str, fps: int = 30) -> bool:
    if not keyword or not keyword.strip() or not words:
        return False
    target_tokens = [_normalize_token(t) for t in _normalize_phrase(keyword).split()]
    target_tokens = [t for t in target_tokens if t]
    if not target_tokens:
        return False

    span_words = [
        w for w in words
        if round(float(w.get("end", 0)) * fps) >= start_f and round(float(w.get("start", 0)) * fps) <= end_f
    ]
    if not span_words:
        return False
    norm_span = [_normalize_token(_normalize_phrase(str(w.get("word", "")))) for w in span_words]

    for i in range(0, len(norm_span) - len(target_tokens) + 1):
        if all(_tokens_fuzzy_match(norm_span[i + k], target_tokens[k]) for k in range(len(target_tokens))):
            return True

    prioritized = sorted(target_tokens, key=lambda t: 10 if t.isdigit() else len(t), reverse=True)
    primary = prioritized[0]
    if primary.isdigit() or len(primary) >= 4:
        return any(_tokens_fuzzy_match(tok, primary) for tok in norm_span)
    return False


def _compute_scene_frame_bounds(storyboard: Dict[str, Any], words: List[Dict[str, Any]], audio_dur: float, fps: int = 30) -> List[Tuple[str, int, int]]:
    scenes = storyboard.get("scenes") or []
    if not scenes:
        return []

    has_bounds = all(
        isinstance(s.get("start"), (int, float))
        and isinstance(s.get("end"), (int, float))
        and float(s["end"]) > float(s["start"])
        for s in scenes
    )
    if has_bounds:
        first = scenes[0]
        is_cover = bool(first.get("is_cover") or str(first.get("id", "")).upper() == "COVER")
        cover_dur = max(0.0, float(first["end"]) - float(first["start"])) if is_cover else 0.0
        # Catat offset dalam frame agar sejalan dengan words[] offset
        return [
            (
                str(s.get("id", "")).upper(),
                round(max(0.0, float(s["start"]) - cover_dur) * fps),
                max(1, round(max(0.0, float(s["end"]) - cover_dur) * fps)),
            )
            for s in scenes
        ]

    # Alignment proporsional + anchor Whisper bila JSON belum punya start/end
    first = scenes[0]
    has_cover = bool(first.get("is_cover") or str(first.get("id", "")).upper() == "COVER")
    nar_scenes = scenes[1:] if has_cover else scenes
    raw_total = sum(max(0.5, float(s.get("duration") or 4.0)) for s in nar_scenes)
    target_dur = audio_dur if audio_dur > 0 else max(1.0, raw_total)
    norm_whisper = [_normalize_token(str(w.get("word", ""))) for w in words]

    rel_starts = [0.0] * len(nar_scenes)
    cursor = 0
    for i in range(1, len(nar_scenes)):
        tokens = [_normalize_token(t) for t in str(nar_scenes[i].get("narrative") or "").split()]
        tokens = [t for t in tokens if len(t) >= 2]
        matched = -1
        if tokens and norm_whisper:
            end_lim = min(len(norm_whisper), cursor + 35)
            if len(tokens) >= 2:
                for j in range(max(1, cursor), end_lim - 1):
                    if norm_whisper[j] == tokens[0] and norm_whisper[j + 1] == tokens[1]:
                        matched = j
                        break
            if matched == -1 and len(tokens[0]) >= 4:
                for j in range(max(1, cursor), min(len(norm_whisper), cursor + 20)):
                    if norm_whisper[j] == tokens[0]:
                        matched = j
                        break
        if matched != -1:
            rel_starts[i] = float(words[matched]["start"])
            cursor = matched + 1
        else:
            prev_w = max(0.5, float(nar_scenes[i - 1].get("duration") or 4.0))
            rel_starts[i] = rel_starts[i - 1] + prev_w * (target_dur / max(0.5, raw_total))
            while cursor < len(words) and float(words[cursor].get("start", 0)) < rel_starts[i]:
                cursor += 1

    bounds: List[Tuple[str, int, int]] = []
    if has_cover:
        bounds.append((str(first.get("id", "COVER")).upper(), 0, 1))
    for i, sc in enumerate(nar_scenes):
        st = rel_starts[i]
        en = rel_starts[i + 1] if i + 1 < len(rel_scenes_len(rel_starts)) else target_dur
        sf = round(st * fps)
        ef = max(sf + 1, round(max(st + 0.1, en) * fps))
        bounds.append((str(sc.get("id", "")).upper(), sf, ef))
    return bounds


def rel_scenes_len(arr: List[float]) -> List[float]:
    return arr


def _validate_clock_props(scene_id: str, preset_id: str, props: Dict[str, Any], errors: List[str]) -> None:
    def _has_text(val: Any) -> bool:
        return isinstance(val, str) and len(val.strip()) > 0

    if preset_id == "clock-flip-card":
        if not (_has_text(props.get("eyebrow")) or _has_text(props.get("topLabel"))):
            errors.append(f"[{scene_id}] {preset_id} wajib punya eyebrow/topLabel eksplisit.")
        if not (_has_text(props.get("caption")) or _has_text(props.get("bottomLabel"))):
            errors.append(f"[{scene_id}] {preset_id} wajib punya caption/bottomLabel eksplisit.")
        if props.get("fromTime") is None or props.get("toTime") is None:
            errors.append(f"[{scene_id}] {preset_id} wajib punya fromTime & toTime.")
    elif preset_id == "clock-analog-sweep":
        if not _has_text(props.get("label")) or not _has_text(props.get("subtitle")):
            errors.append(f"[{scene_id}] {preset_id} wajib punya label & subtitle (cegah teks stasiun default).")
        if "hoursElapsed" in props and props.get("hoursElapsed") is not None:
            he = props.get("hoursElapsed")
            if isinstance(he, bool) or not isinstance(he, (int, float)) or he <= 0:
                errors.append(
                    f"[{scene_id}] {preset_id} prop hoursElapsed wajib berupa angka > 0 (ditemukan: {he!r})."
                )
    elif preset_id == "clock-radial-arc":
        if not (_has_text(props.get("headerTag")) or _has_text(props.get("label"))):
            errors.append(f"[{scene_id}] {preset_id} wajib punya headerTag/label.")
        if not (_has_text(props.get("footerLabel")) or _has_text(props.get("subText"))):
            errors.append(f"[{scene_id}] {preset_id} wajib punya footerLabel/subText.")
        if props.get("displayMode") == "percent" and not _has_text(props.get("centerSubLabel")):
            errors.append(f"[{scene_id}] {preset_id} mode percent wajib punya centerSubLabel.")
    elif preset_id == "clock-subway-led":
        if not (_has_text(props.get("stationName")) and _has_text(props.get("displayTime")) and _has_text(props.get("alertStatus"))):
            errors.append(f"[{scene_id}] {preset_id} wajib punya stationName, displayTime, & alertStatus.")
    elif preset_id == "clock-rolling-digits":
        if not (_has_text(props.get("eyebrow")) and _has_text(props.get("suffixLabel"))):
            errors.append(f"[{scene_id}] {preset_id} wajib punya eyebrow & suffixLabel.")
    elif preset_id == "clock-cctv-rec":
        if not (_has_text(props.get("cameraLabel")) and _has_text(props.get("locationLabel")) and _has_text(props.get("timestampText"))):
            errors.append(f"[{scene_id}] {preset_id} wajib punya cameraLabel, locationLabel, & timestampText.")


def _parse_audio_index_ids(index_path: str) -> Set[str]:
    ids: Set[str] = set()
    for line in Path(index_path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or line.startswith("["):
            continue
        parts = line.split("|")
        if parts and parts[0].strip():
            ids.add(parts[0].strip())
    return ids


def validate_effects_bundle(
    effects: Dict[str, Any],
    storyboard: Dict[str, Any],
    whisper: Optional[Dict[str, Any]] = None,
    video_scenes_override: Optional[Set[str]] = None,
    audio_index_path: Optional[str] = None,
    fps: int = 30,
) -> Dict[str, Any]:
    """Memvalidasi penuh storyboard_effects.json terhadap Storyboard, Whisper, & Audio Index."""
    errors: List[str] = []
    scenes = storyboard.get("scenes") or []
    id_to_idx = {str(s.get("id", "")).upper(): i for i, s in enumerate(scenes)}

    if video_scenes_override is not None:
        video_ids = {v.upper() for v in video_scenes_override}
    else:
        video_ids = {
            str(s.get("id", "")).upper()
            for s in scenes
            if str(s.get("media_mode") or "").lower() == "video"
            or bool(s.get("video_file"))
            or str(s.get("asset_file") or "").lower().endswith((".mp4", ".webm", ".mov"))
        }

    words = (whisper or {}).get("words") or []
    audio_dur = float((whisper or {}).get("duration") or 0.0)
    frame_bounds = _compute_scene_frame_bounds(storyboard, words, audio_dur, fps)
    bounds_map = {sid: (sf, ef) for sid, sf, ef in frame_bounds}

    cover_frames = 0
    if scenes:
        first_sc = scenes[0]
        is_cov = bool(first_sc.get("is_cover") or str(first_sc.get("id", "")).upper() == "COVER")
        if is_cov:
            if isinstance(first_sc.get("start"), (int, float)) and isinstance(first_sc.get("end"), (int, float)):
                cover_frames = max(0, round((float(first_sc["end"]) - float(first_sc["start"])) * fps))
            else:
                cover_frames = max(0, round(float(first_sc.get("duration") or 1.0) * fps))

    hero_cfg = effects.get("heroHook") or {}
    hero_active = bool(hero_cfg and hero_cfg.get("style") and hero_cfg.get("style") != "none")
    hero_end = int(hero_cfg.get("durationInFrames") or 145) if hero_active else 0

    style_profile = effects.get("styleProfile")
    if isinstance(style_profile, dict):
        vs = style_profile.get("visualSignature")
        if vs is not None and str(vs) not in VALID_VISUAL_SIGNATURES:
            errors.append(
                f"[styleProfile] visualSignature tidak valid: '{vs}' (gunakan editorial-clean | fullbleed-scrim | tilted-storycard)."
            )
        pp = style_profile.get("pacingProfile")
        if pp is not None and str(pp) not in VALID_PACING_PROFILES:
            errors.append(
                f"[styleProfile] pacingProfile tidak valid: '{pp}' (gunakan cinematic-breath | balanced-explainer | high-retention-pulse)."
            )

    def _check_hero_clearance(block_label: str, sid: str, sf: int, ef: int) -> None:
        if not hero_active or str(sid).upper() == "COVER":
            return
        sf_abs = sf + cover_frames
        ef_abs = ef + cover_frames
        if sf_abs < hero_end and (ef_abs - hero_end) < 36:
            rem = max(0, ef_abs - hero_end)
            errors.append(
                f"[{block_label}:{sid}] bertabrakan dengan HeroHook (berakhir di frame {hero_end}); "
                f"sisa durasi setelah HeroHook hanya {rem} frames (< 36f). Pindahkan ke adegan berikutnya atau tambah endSceneId span."
            )

    occupied_ranges: List[Tuple[int, int, str]] = []

    def _register_span(block_label: str, sid: str, end_sid: Optional[str]) -> Tuple[int, int]:
        su = sid.upper()
        if su not in id_to_idx:
            errors.append(f"[{block_label}] sceneId '{sid}' tidak ditemukan di storyboard.")
            return (0, 0)
        if su in video_ids:
            errors.append(f"[{block_label}] DILARANG menimpa adegan video '{sid}'.")
        s_idx = id_to_idx[su]
        e_idx = s_idx
        if end_sid:
            eu = end_sid.upper()
            if eu not in id_to_idx:
                errors.append(f"[{block_label}] endSceneId '{end_sid}' tidak ditemukan.")
            elif id_to_idx[eu] <= s_idx:
                errors.append(f"[{block_label}] endSceneId '{end_sid}' harus setelah '{sid}'.")
            else:
                e_idx = id_to_idx[eu]
                for k in range(s_idx, e_idx + 1):
                    kid = str(scenes[k].get("id", "")).upper()
                    if kid in video_ids:
                        errors.append(f"[{block_label}] Span '{sid}..{end_sid}' menyerap adegan video '{kid}'.")
        for prev_s, prev_e, prev_lbl in occupied_ranges:
            if s_idx <= prev_e and e_idx >= prev_s:
                errors.append(f"[{block_label}] Span '{sid}' tumpang tindih dengan '{prev_lbl}'.")
        occupied_ranges.append((s_idx, e_idx, f"{block_label}:{sid}"))
        sf = bounds_map.get(su, (0, 1))[0]
        ef_id = str(scenes[e_idx].get("id", "")).upper()
        ef = bounds_map.get(ef_id, (sf, sf + 1))[1]
        return (sf, ef)

    cue_total = 0
    cue_matched = 0
    cue_fallbacks: List[str] = []

    def _check_cue(label: str, sf: int, ef: int, kw: Optional[str]) -> None:
        nonlocal cue_total, cue_matched
        if not kw or not words:
            return
        cue_total += 1
        if _match_cue_in_words(words, sf, ef, kw, fps):
            cue_matched += 1
        else:
            cue_fallbacks.append(f"{label}: '{kw}'")
            errors.append(f"[Cue Sync] Keyword fallback (tidak ditemukan di Whisper): {label} -> '{kw}'")

    for card in effects.get("dossierCards") or []:
        sid = str(card.get("sceneId", ""))
        sf, ef = _register_span("dossierCards", sid, card.get("endSceneId"))
        _check_hero_clearance("dossierCards", sid, sf, ef)
        bullets = card.get("bullets") or []
        if len(bullets) > 4:
            errors.append(f"[dossierCards:{sid}] maksimal 4 bullets (ditemukan {len(bullets)}).")
        for idx, b in enumerate(bullets):
            _validate_icon(f"dossierCards:{sid}.bullet[{idx}].icon", b.get("icon"), errors)
            _check_cue(f"{sid}.bullet[{idx}]", sf, ef, b.get("triggerKeyword"))
        _check_cue(f"{sid}.bottomPill", sf, ef, card.get("bottomPillTriggerKeyword"))

    for qc in effects.get("quoteCards") or []:
        sid = str(qc.get("sceneId", ""))
        sf, ef = _register_span("quoteCards", sid, qc.get("endSceneId"))
        _check_hero_clearance("quoteCards", sid, sf, ef)

    prev_preset_idx = -1
    prev_preset_sid = ""
    for sp in effects.get("scenePresets") or []:
        sid = str(sp.get("sceneId", ""))
        su = sid.upper()
        pid = str(sp.get("presetId", ""))
        if su in id_to_idx:
            cur_idx = id_to_idx[su]
            if cur_idx < prev_preset_idx:
                errors.append(
                    f"[scenePresets:{sid}] Urutan tidak kronologis: '{sid}' muncul setelah '{prev_preset_sid}'. Susun scenePresets[] menaik sesuai urutan narasi."
                )
            else:
                prev_preset_idx = cur_idx
                prev_preset_sid = sid
        if pid not in OFFICIAL_PRESETS:
            errors.append(f"[{sid}] presetId tidak dikenal: '{pid}' (wajib 1 dari {len(OFFICIAL_PRESETS)} preset resmi).")
        display_mode = sp.get("displayMode")
        if display_mode is not None and str(display_mode) not in VALID_DISPLAY_MODES:
            errors.append(
                f"[scenePresets:{sid}] displayMode tidak valid: '{display_mode}' (gunakan fullscreen | split-left-media | floating-card)."
            )
        sf, ef = _register_span(f"scenePresets({pid})", sid, sp.get("endSceneId"))
        _check_hero_clearance(f"scenePresets({pid})", sid, sf, ef)
        props = sp.get("props") or {}
        if pid.startswith("clock-"):
            _validate_clock_props(sid, pid, props, errors)
        if pid == "split-dossier":
            bullets = props.get("bullets") or []
            if len(bullets) > 4:
                errors.append(f"[scenePresets(split-dossier):{sid}] maksimal 4 bullets (ditemukan {len(bullets)}).")
            for idx, b in enumerate(bullets):
                _validate_icon(f"{sid}.split-dossier.bullet[{idx}].icon", b.get("icon"), errors)
                _check_cue(f"{sid}.bullet[{idx}]", sf, ef, b.get("triggerKeyword"))
            _check_cue(f"{sid}.bottomPill", sf, ef, props.get("bottomPillTriggerKeyword"))
        elif pid == "split-feed":
            if "contextIcon" in props and props.get("contextIcon") is not None:
                _validate_icon(f"{sid}.split-feed.contextIcon", props.get("contextIcon"), errors)
            for idx, c in enumerate(props.get("cards") or []):
                _check_cue(f"{sid}.card[{idx}]", sf, ef, c.get("triggerKeyword"))
            dc = props.get("dismissedCard") or {}
            _check_cue(f"{sid}.dismissedCard", sf, ef, dc.get("triggerKeyword"))
        elif pid == "evidence-board-strings":
            for idx, c in enumerate(props.get("cards") or []):
                if "icon" in c and c.get("icon") is not None:
                    _validate_icon(f"{sid}.evidence-board-strings.card[{idx}].icon", c.get("icon"), errors)
                _check_cue(f"{sid}.card[{idx}]", sf, ef, c.get("triggerKeyword"))
        elif pid in {
            "timeline-tracker",
            "domino-cascade",
            "chat-message-thread",
            "split-checklist",
            "funnel-drop-viz",
            "payslip-deduction-card",
            "milestone-ladder-climb",
            "corner-glass-checklist",
            "split-metric-bars",
        }:
            for key in ("nodes", "steps", "messages", "items", "bars", "stages", "deductions"):
                for idx, entry in enumerate(props.get(key) or []):
                    _check_cue(f"{sid}.{key[:-1]}[{idx}]", sf, ef, entry.get("triggerKeyword"))

    # Validasi overlayStyleOverrides[] (varian valid, anti-monoton, & anti-duplikasi CornerHUD)
    corner_hud = effects.get("cornerHud") or {}
    milestone_ids = {str(m.get("fromSceneId", "")).upper() for m in corner_hud.get("milestones") or []}
    hide_hud_ids = {str(x).upper() for x in corner_hud.get("hideOnSceneIds") or []}

    prev_variant: Optional[str] = None
    for ov in effects.get("overlayStyleOverrides") or []:
        sid = str(ov.get("sceneId", ""))
        su = sid.upper()
        if su not in id_to_idx:
            errors.append(f"[overlayStyleOverrides] sceneId '{sid}' tidak ditemukan.")
        else:
            sf, ef = bounds_map.get(su, (0, 1))
            _check_hero_clearance("overlayStyleOverrides", sid, sf, ef)
        var = str(ov.get("variant", ""))
        if var not in OVERLAY_VARIANTS:
            errors.append(f"[overlayStyleOverrides:{sid}] variant tidak valid: '{var}'.")
        elif prev_variant == var:
            errors.append(f"[overlayStyleOverrides:{sid}] Melanggar Zero Consecutive Same Style ('{var}' berulang berturut-turut).")
        prev_variant = var
        if not var.startswith("center-") and su in milestone_ids and su not in hide_hud_ids:
            errors.append(f"[overlayStyleOverrides:{sid}] Varian non-center '{var}' berduplikasi dengan CornerHUD; tambahkan '{sid}' ke cornerHud.hideOnSceneIds.")

    # Validasi ikon opsional pada cornerHud.milestones[] & subtitlePolicy.emphasisCallouts[]
    for idx, m in enumerate(corner_hud.get("milestones") or []):
        if "icon" in m and m.get("icon") is not None:
            _validate_icon(f"cornerHud.milestones[{idx}].icon", m.get("icon"), errors)

    sub_policy = effects.get("subtitlePolicy") or {}
    for idx, ec in enumerate(sub_policy.get("emphasisCallouts") or []):
        if "icon" in ec and ec.get("icon") is not None:
            _validate_icon(f"subtitlePolicy.emphasisCallouts[{idx}].icon", ec.get("icon"), errors)

    # Verifikasi ID Audio bila available_assets_index_*.txt tersedia
    if audio_index_path:
        valid_audio = _parse_audio_index_ids(audio_index_path)
        audio_design = effects.get("audioDesign") or {}
        bgm_id = audio_design.get("bgmId")
        if bgm_id and bgm_id not in valid_audio:
            errors.append(f"[audioDesign] bgmId '{bgm_id}' tidak ada di {Path(audio_index_path).name}.")
        for cue in audio_design.get("sfxCues") or []:
            sfx_id = cue.get("sfxId")
            if sfx_id and sfx_id not in valid_audio:
                errors.append(f"[audioDesign:{cue.get('sceneId')}] sfxId '{sfx_id}' tidak ada di {Path(audio_index_path).name}.")

    # Validasi optional proposedNewPresets[] (Blueprint Bridge untuk agent lokal)
    proposed_ids: List[str] = []
    for idx, prop in enumerate(effects.get("proposedNewPresets") or []):
        pid_new = str(prop.get("id", "")).strip()
        if not pid_new or not re.match(r"^[a-z0-9-]+$", pid_new):
            errors.append(f"[proposedNewPresets[{idx}]] id harus kebab-case non-kosong ('{pid_new}').")
        elif pid_new in OFFICIAL_PRESETS:
            errors.append(f"[proposedNewPresets[{idx}]] id '{pid_new}' sudah terdaftar di preset resmi; langsung pakai di scenePresets[].")
        else:
            proposed_ids.append(pid_new)

        cat = str(prop.get("category", "")).strip()
        if cat not in OFFICIAL_CATEGORIES:
            errors.append(f"[proposedNewPresets:{pid_new}] category tidak valid: '{cat}'.")

        tsid = str(prop.get("targetSceneId", "")).strip()
        tsu = tsid.upper()
        if tsu not in id_to_idx:
            errors.append(f"[proposedNewPresets:{pid_new}] targetSceneId '{tsid}' tidak ditemukan.")
        elif tsu in video_ids:
            errors.append(f"[proposedNewPresets:{pid_new}] targetSceneId '{tsid}' adalah adegan video (dilarang).")

        if not str(prop.get("visualLayout", "")).strip() or not str(prop.get("animationTimeline", "")).strip():
            errors.append(f"[proposedNewPresets:{pid_new}] visualLayout dan animationTimeline wajib diisi lengkap.")

    density_report = evaluate_animation_density(effects, storyboard)

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "warnings": density_report["warnings"],
        "density_report": density_report,
        "proposed_presets": proposed_ids,
        "cue_sync": {
            "total": cue_total,
            "matched": cue_matched,
            "fallbacks": cue_fallbacks,
        },
    }


def evaluate_animation_density(
    effects: Dict[str, Any],
    storyboard: Dict[str, Any],
) -> Dict[str, Any]:
    """Audit kepadatan animasi berbasis tier durasi (non-blocking advisory)."""
    scenes = [s for s in storyboard.get("scenes", []) if not s.get("is_cover")]
    id_to_idx: Dict[str, int] = {}
    starts: List[float] = []
    ends: List[float] = []
    cursor = 0.0
    for idx, sc in enumerate(scenes):
        sid = str(sc.get("id", "")).strip().upper()
        dur = float(sc.get("duration") or sc.get("duration_sec") or 0.0)
        if dur <= 0.0:
            dur = 5.0
        id_to_idx[sid] = idx
        starts.append(cursor)
        cursor += dur
        ends.append(cursor)

    total_duration_sec = round(cursor, 2)
    if total_duration_sec <= 150.0:
        tier, min_presets, max_presets, max_gap_sec = "short", 4, 6, 30.0
    elif total_duration_sec <= 420.0:
        tier, min_presets, max_presets, max_gap_sec = "mid", 7, 11, 45.0
    else:
        tier, min_presets, max_presets, max_gap_sec = "long", 12, 18, 60.0

    intervals: List[Tuple[float, float]] = []
    preset_count = 0

    hero = effects.get("heroHook") or {}
    if hero.get("enabled"):
        preset_count += 1
        hero_dur = float(hero.get("durationInFrames") or 120) / 30.0
        intervals.append((0.0, min(total_duration_sec, max(3.0, hero_dur))))

    all_blocks: List[Dict[str, Any]] = []
    all_blocks.extend(effects.get("scenePresets") or [])
    all_blocks.extend(effects.get("dossierCards") or [])
    all_blocks.extend(effects.get("quoteCards") or [])

    for blk in all_blocks:
        sid = str(blk.get("sceneId", "")).strip().upper()
        if sid not in id_to_idx:
            continue
        s_idx = id_to_idx[sid]
        eid = str(blk.get("endSceneId", "") or "").strip().upper()
        e_idx = id_to_idx.get(eid, s_idx) if eid else s_idx
        if e_idx < s_idx:
            e_idx = s_idx
        preset_count += 1
        intervals.append((starts[s_idx], ends[e_idx]))

    # Gabungkan interval untuk menghitung persentase layar grafis dan max dead-zone gap
    intervals.sort(key=lambda x: x[0])
    merged: List[Tuple[float, float]] = []
    for st, en in intervals:
        if not merged or st > merged[-1][1]:
            merged.append((st, en))
        else:
            merged[-1] = (merged[-1][0], max(merged[-1][1], en))

    covered_sec = sum(en - st for st, en in merged)
    coverage_ratio = round(covered_sec / total_duration_sec, 3) if total_duration_sec > 0 else 0.0

    max_gap_found = 0.0
    if merged and total_duration_sec > 0:
        max_gap_found = max(max_gap_found, merged[0][0])
        for i in range(1, len(merged)):
            max_gap_found = max(max_gap_found, merged[i][0] - merged[i - 1][1])
        max_gap_found = max(max_gap_found, total_duration_sec - merged[-1][1])
    elif total_duration_sec > 0:
        max_gap_found = total_duration_sec
    max_gap_found = round(max_gap_found, 2)

    warnings: List[str] = []
    if total_duration_sec >= 60.0 and preset_count < min_presets:
        warnings.append(
            f"[density:{tier}] Total preset ({preset_count}) di bawah target {tier} "
            f"({min_presets}-{max_presets} preset untuk {total_duration_sec:.0f}s). "
            f"Pertimbangkan menambah preset katalog atau proposedNewPresets[]."
        )
    if coverage_ratio > 0.65:
        warnings.append(
            f"[density:{tier}] Porsi layar grafis ({coverage_ratio * 100:.1f}%) melampaui 65% "
            f"(risiko visual fatigue). Sisakan 55%-65% breathing room pada adegan emosional/video."
        )
    if total_duration_sec >= 60.0 and max_gap_found > max_gap_sec:
        warnings.append(
            f"[density:{tier}] Terdeteksi dead-zone gap sepanjang {max_gap_found:.1f}s "
            f"(batas {tier}: <= {max_gap_sec:.0f}s) tanpa preset utama."
        )

    return {
        "tier": tier,
        "total_duration_sec": total_duration_sec,
        "total_presets": preset_count,
        "target_presets": [min_presets, max_presets],
        "coverage_ratio": coverage_ratio,
        "max_gap_sec": max_gap_found,
        "max_gap_limit_sec": max_gap_sec,
        "warnings": warnings,
    }


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Gatekeeper validator untuk storyboard_effects.json")
    parser.add_argument("--effects", required=True, help="Path ke storyboard_effects.json")
    parser.add_argument("--storyboard", required=True, help="Path ke Storyboard_*.json atau remotion_storyboard_lean.txt")
    parser.add_argument("--whisper", help="Path ke whisper_transcript.json")
    parser.add_argument("--audio-index", help="Path ke available_assets_index_*.txt")
    parser.add_argument("--video-scenes", help="Daftar ID adegan video fisik dipisah koma")
    args = parser.parse_args(argv)

    try:
        from storyboard_loader import load_storyboard_universal
    except ImportError:
        from tools.storyboard_loader import load_storyboard_universal

    fx = json.loads(Path(args.effects).read_text(encoding="utf-8"))
    sb = load_storyboard_universal(args.storyboard)
    wh = json.loads(Path(args.whisper).read_text(encoding="utf-8")) if args.whisper else None
    override = (
        {s.strip().upper() for s in args.video_scenes.split(",") if s.strip()}
        if args.video_scenes
        else None
    )

    result = validate_effects_bundle(fx, sb, wh, override, args.audio_index)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["valid"] else 1


if __name__ == "__main__":
    sys.exit(main())
