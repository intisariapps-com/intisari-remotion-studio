import json
import sys
import tempfile
import unittest
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from pre_flight_analyzer import analyze_storyboard  # type: ignore  # noqa: E402
from effects_validator import evaluate_animation_density, validate_effects_bundle  # type: ignore  # noqa: E402


def _sample_storyboard():
    return {
        "title": "Episode Uji Finansial",
        "aspect_ratio": "16:9",
        "scenes": [
            {
                "id": "COVER",
                "is_cover": True,
                "duration": 4.0,
                "text_overlay": "OVERLAY: CUMA SEGINI, KOK?",
            },
            {
                "id": "ADEGAN_01",
                "media_mode": "video",
                "duration": 5.0,
                "narrative": "Kamu punya gaji tetap.",
                "text_overlay": "OVERLAY: SALDO AMAN (tengah-atas, 00:01-00:04)",
            },
            {
                "id": "ADEGAN_06",
                "media_mode": "still",
                "duration": 5.0,
                "narrative": "Hari gajian pertamamu.",
                "text_overlay": "OVERLAY: HARI GAJIAN #1 (tengah-atas, 00:26-00:29)",
            },
            {
                "id": "ADEGAN_11",
                "media_mode": "still",
                "duration": 5.0,
                "narrative": "Kamu memesan kopi susu seharga tiga puluh lima ribu.",
                "image_prompt": "clear plastic iced coffee cup on wooden counter",
                "text_overlay": "TEKS_GAMBAR: KOPI SUSU",
            },
            {
                "id": "ADEGAN_12",
                "media_mode": "still",
                "duration": 5.0,
                "narrative": "Biasanya menyeduh lima puluh liter air dan jeriken biru.",
                "text_overlay": None,
            },
            {
                "id": "ADEGAN_25",
                "media_mode": "still",
                "duration": 5.0,
                "narrative": "Masalahnya jebakan ini memicu efek berantai.",
                "text_overlay": None,
            },
            {
                "id": "ADEGAN_40",
                "media_mode": "still",
                "duration": 5.0,
                "narrative": "Jam sembilan masuk, jam sepuluh habis.",
                "text_overlay": "OVERLAY: 09:00 -> 10:00 HABIS (tengah-atas, 03:16-03:19)",
            },
            {
                "id": "ADEGAN_58",
                "media_mode": "still",
                "duration": 5.0,
                "narrative": "Kebutuhan nyata atau keinginan?",
                "text_overlay": "OVERLAY: KEBUTUHAN VS KEINGINAN (tengah-atas, 04:46-04:49)",
            },
        ],
    }


def _sample_whisper():
    return {
        "duration": 35.0,
        "words": [
            {"word": "Kamu", "start": 0.0, "end": 0.5},
            {"word": "memesan", "start": 10.0, "end": 10.5},
            {"word": "kopi", "start": 10.5, "end": 11.0},
            {"word": "susu.", "start": 11.0, "end": 11.5},
            {"word": "50", "start": 15.0, "end": 15.4},
            {"word": "liter", "start": 15.4, "end": 15.8},
            {"word": "dan", "start": 15.8, "end": 16.0},
            {"word": "jerigan", "start": 16.0, "end": 16.5},
            {"word": "biru.", "start": 16.5, "end": 17.0},
        ],
    }


class TestPluginTools(unittest.TestCase):
    def test_pre_flight_analyzer_detects_videos_overlays_gaps_and_anchors(self):
        report = analyze_storyboard(
            _sample_storyboard(),
            _sample_whisper(),
            video_scenes_override={"ADEGAN_01", "ADEGAN_58"},
        )
        self.assertEqual(report["video_scenes"], ["ADEGAN_01", "ADEGAN_58"])
        self.assertEqual(len(report["overlays"]), 5)
        self.assertEqual(len(report["teks_gambar_gaps"]), 1)
        self.assertEqual(report["teks_gambar_gaps"][0]["sceneId"], "ADEGAN_11")
        self.assertEqual(report["teks_gambar_gaps"][0]["expectedText"], "KOPI SUSU")
        anchor_ids = {a["sceneId"] for a in report["visual_anchors"]}
        self.assertIn("ADEGAN_40", anchor_ids)

    def test_validator_rejects_video_override_and_unknown_preset(self):
        effects = {
            "scenePresets": [
                {"sceneId": "ADEGAN_01", "presetId": "clock-flip-card", "props": {"eyebrow": "A", "fromTime": "09:00", "toTime": "10:00", "caption": "B"}},
                {"sceneId": "ADEGAN_25", "presetId": "unknown-fx", "props": {}},
            ]
        }
        res = validate_effects_bundle(effects, _sample_storyboard(), _sample_whisper())
        self.assertFalse(res["valid"])
        joined = "\n".join(res["errors"])
        self.assertIn("ADEGAN_01", joined)
        self.assertIn("unknown-fx", joined)

    def test_validator_enforces_all_6_clock_prop_guards(self):
        effects = {
            "scenePresets": [
                {"sceneId": "ADEGAN_06", "presetId": "clock-analog-sweep", "props": {}},
                {"sceneId": "ADEGAN_40", "presetId": "clock-subway-led", "props": {"displayTime": "09:00"}},
            ]
        }
        res = validate_effects_bundle(effects, _sample_storyboard(), _sample_whisper())
        self.assertFalse(res["valid"])
        joined = "\n".join(res["errors"])
        self.assertIn("clock-analog-sweep", joined)
        self.assertIn("clock-subway-led", joined)

    def test_validator_rejects_consecutive_identical_overlay_variants(self):
        effects = {
            "overlayStyleOverrides": [
                {"sceneId": "ADEGAN_06", "variant": "center-editorial-title", "eyebrow": "A"},
                {"sceneId": "ADEGAN_40", "variant": "center-editorial-title", "eyebrow": "B"},
            ]
        }
        res = validate_effects_bundle(effects, _sample_storyboard(), _sample_whisper())
        self.assertFalse(res["valid"])
        self.assertTrue(any("Zero Consecutive Same Style" in err for err in res["errors"]))

    def test_validator_fuzzy_cue_sync_accepts_number_and_levenshtein_and_rejects_fallback(self):
        good_effects = {
            "dossierCards": [
                {
                    "sceneId": "ADEGAN_11",
                    "endSceneId": "ADEGAN_12",
                    "theme": "dark-amber",
                    "topBadge": "TES",
                    "title": "STOK",
                    "bullets": [
                        {"icon": "☕", "text": "Kopi susu", "triggerKeyword": "kopi susu"},
                        {"icon": "💧", "text": "50 liter air", "triggerKeyword": "lima puluh liter"},
                        {"icon": "🛢️", "text": "Jeriken biru", "triggerKeyword": "jeriken biru"},
                    ],
                    "bottomPill": "AMAN",
                    "bottomPillTriggerKeyword": "biru",
                }
            ],
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_25",
                    "presetId": "domino-cascade",
                    "props": {
                        "eyebrow": "EFEK",
                        "title": "DOMINO",
                        "steps": [{"label": "1", "metric": "Rp35K", "detail": "Kopi"}],
                    },
                }
            ],
        }
        ok = validate_effects_bundle(good_effects, _sample_storyboard(), _sample_whisper())
        self.assertTrue(ok["valid"], msg=f"Unexpected errors: {ok['errors']}")
        self.assertEqual(ok["cue_sync"]["fallbacks"], [])

        bad_effects = {
            "dossierCards": [
                {
                    "sceneId": "ADEGAN_11",
                    "endSceneId": "ADEGAN_12",
                    "theme": "dark-amber",
                    "topBadge": "TES",
                    "title": "STOK",
                    "bullets": [
                        {"icon": "❌", "text": "Salah", "triggerKeyword": "kata_tidak_ada_sama_sekali"},
                    ],
                    "bottomPill": "AMAN",
                }
            ]
        }
        fail = validate_effects_bundle(bad_effects, _sample_storyboard(), _sample_whisper())
        self.assertFalse(fail["valid"])
        self.assertEqual(len(fail["cue_sync"]["fallbacks"]), 1)

    def test_validator_verifies_audio_ids_against_index_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            idx_path = Path(tmp) / "available_assets_index_test.txt"
            idx_path.write_text(
                "[AUDIO_MAIN] id|kat|dur|loop|mood|use|rel_path\n"
                "darkness-terminus-void-155133711|Musik|100s|yes|gelap|latar|Source/Music/dark.opus\n"
                "click-button-firm|SFX_Kit|-|no|auto|click|Source/SFX_Kit/click.wav\n",
                encoding="utf-8",
            )
            effects_ok = {
                "audioDesign": {
                    "bgmId": "darkness-terminus-void-155133711",
                    "sfxCues": [{"sceneId": "ADEGAN_06", "sfxId": "click-button-firm"}],
                }
            }
            res_ok = validate_effects_bundle(
                effects_ok, _sample_storyboard(), _sample_whisper(), audio_index_path=str(idx_path)
            )
            self.assertTrue(res_ok["valid"], msg=f"Errors: {res_ok['errors']}")

            effects_bad = {
                "audioDesign": {
                    "bgmId": "bgm-halusinasi",
                    "sfxCues": [{"sceneId": "ADEGAN_06", "sfxId": "sfx-palsu"}],
                }
            }
            res_bad = validate_effects_bundle(
                effects_bad, _sample_storyboard(), _sample_whisper(), audio_index_path=str(idx_path)
            )
            self.assertFalse(res_bad["valid"])
            self.assertEqual(len(res_bad["errors"]), 2)

    def test_validator_rejects_unknown_icon_token_and_non_numeric_hours_elapsed(self):
        effects_bad = {
            "dossierCards": [
                {
                    "sceneId": "ADEGAN_11",
                    "theme": "dark-amber",
                    "topBadge": "TES",
                    "title": "STOK",
                    "bullets": [
                        {"icon": "non-existent-weird-icon", "text": "Tes"},
                    ],
                    "bottomPill": "OK",
                }
            ],
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_40",
                    "presetId": "clock-analog-sweep",
                    "props": {
                        "label": "PAGI",
                        "subtitle": "05.45 WIB",
                        "hoursElapsed": "3 JAM",
                    },
                }
            ],
        }
        res_bad = validate_effects_bundle(effects_bad, _sample_storyboard(), _sample_whisper())
        self.assertFalse(res_bad["valid"])
        joined = "\n".join(res_bad["errors"])
        self.assertIn("non-existent-weird-icon", joined)
        self.assertIn("hoursElapsed", joined)

        effects_good = {
            "dossierCards": [
                {
                    "sceneId": "ADEGAN_11",
                    "theme": "dark-amber",
                    "topBadge": "TES",
                    "title": "STOK",
                    "bullets": [
                        {"icon": "file-text", "text": "Fotokopi KK"},
                    ],
                    "bottomPill": "OK",
                }
            ],
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_40",
                    "presetId": "clock-analog-sweep",
                    "props": {
                        "label": "PAGI",
                        "subtitle": "05.45 WIB",
                        "hoursElapsed": 3,
                    },
                }
            ],
        }
        res_good = validate_effects_bundle(effects_good, _sample_storyboard(), _sample_whisper())
        self.assertTrue(res_good["valid"], msg=f"Unexpected errors: {res_good['errors']}")

    def test_validator_rejects_hero_hook_opening_collision_with_short_remainder(self):
        sb = {
            "title": "Opening Collision Check",
            "scenes": [
                {"id": "COVER", "is_cover": True, "duration": 1.0},
                {"id": "ADEGAN_01", "media_mode": "still", "duration": 2.67},
                {"id": "ADEGAN_02", "media_mode": "still", "duration": 4.36},
            ],
        }
        bad = {
            "heroHook": {
                "style": "cinematic-3tier",
                "eyebrow": "DOKUMENTER",
                "headline": "JUDUL",
                "subPrefix": "Sub ",
                "subHighlight": "inti",
                "durationInFrames": 90,
            },
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_01",
                    "presetId": "clock-analog-sweep",
                    "props": {"label": "PAGI", "subtitle": "05.45 WIB", "hoursElapsed": 5.75},
                }
            ],
        }
        res_bad = validate_effects_bundle(bad, sb, {"words": []})
        self.assertFalse(res_bad["valid"])
        self.assertIn("HeroHook", "\n".join(res_bad["errors"]))

        good = {
            "heroHook": bad["heroHook"],
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_01",
                    "endSceneId": "ADEGAN_02",
                    "presetId": "clock-analog-sweep",
                    "props": {"label": "PAGI", "subtitle": "05.45 WIB", "hoursElapsed": 5.75},
                }
            ],
        }
        res_good = validate_effects_bundle(good, sb, {"words": []})
        self.assertTrue(res_good["valid"], msg=f"Unexpected errors: {res_good['errors']}")

    def test_validator_accepts_wave2_presets(self):
        effects = {
            "scenePresets": [
                {"sceneId": "ADEGAN_06", "presetId": "chat-message-thread", "props": {"headerTitle": "Grup"}},
                {"sceneId": "ADEGAN_11", "presetId": "split-checklist", "props": {"title": "Syarat"}},
                {"sceneId": "ADEGAN_25", "presetId": "funnel-drop-viz", "props": {"title": "Seleksi"}},
                {"sceneId": "ADEGAN_40", "presetId": "payslip-deduction-card", "props": {"title": "Slip Gaji"}},
            ]
        }
        res = validate_effects_bundle(effects, _sample_storyboard(), _sample_whisper())
        self.assertTrue(res["valid"], msg=f"Unexpected errors: {res['errors']}")

    def test_validator_validates_proposed_new_presets(self):
        good = {
            "proposedNewPresets": [
                {
                    "id": "receipt-burn-meter",
                    "name": "Receipt Burn Meter",
                    "category": "data-viz",
                    "targetSceneId": "ADEGAN_11",
                    "narrativeReason": "Narasi membahas kebocoran uang harian seperti kertas terbakar.",
                    "visualLayout": "Struk panjang di tengah dengan bar persentase sisa gaji menyusut.",
                    "animationTimeline": "0-20f struk masuk, 20-110f angka terkikis, 110-150f badge sisa akhir.",
                    "props": {"title": "BOCOR HARIAN", "amount": 35000},
                }
            ]
        }
        res_ok = validate_effects_bundle(good, _sample_storyboard(), _sample_whisper())
        self.assertTrue(res_ok["valid"], msg=f"Unexpected errors: {res_ok['errors']}")
        self.assertEqual(res_ok.get("proposed_presets"), ["receipt-burn-meter"])

        bad = {
            "proposedNewPresets": [
                {
                    "id": "domino-cascade",
                    "category": "unknown-cat",
                    "targetSceneId": "ADEGAN_01",
                    "visualLayout": "",
                    "animationTimeline": "",
                }
            ]
        }
        res_bad = validate_effects_bundle(bad, _sample_storyboard(), _sample_whisper())
        self.assertFalse(res_bad["valid"])
        joined = "\n".join(res_bad["errors"])
        self.assertIn("sudah terdaftar", joined)
        self.assertIn("video", joined)

    def test_validator_accepts_wave3_presets(self):
        effects = {
            "scenePresets": [
                {"sceneId": "ADEGAN_06", "presetId": "evidence-board-strings", "props": {"title": "TERHUBUNG"}},
                {"sceneId": "ADEGAN_11", "presetId": "milestone-ladder-climb", "props": {"title": "TANGGA"}},
                {"sceneId": "ADEGAN_25", "presetId": "risk-gauge-needle", "props": {"eyebrow": "RISIKO"}},
                {"sceneId": "ADEGAN_40", "presetId": "split-before-after-wipe", "props": {"deltaBadge": "+80%"}},
            ]
        }
        res = validate_effects_bundle(effects, _sample_storyboard(), _sample_whisper())
        self.assertTrue(res["valid"], msg=f"Unexpected errors: {res['errors']}")

    def test_universal_loader_supports_remotion_lean_txt_v2(self):
        import tempfile
        from pathlib import Path
        from storyboard_loader import load_storyboard_universal

        lean_txt = "\n".join([
            "# REMOTION EDITORIAL LEAN v2 | Uji Lean Loader",
            r"SOURCE_DIR: C:\projects\episodes\Episode_Uji",
            "ASPECT: 16:9 | MODE: HYBRID (1 VIDEO, 2 IMAGE) | AUDIO: narasi.wav (20.00s) | WHISPER: YES (12 words)",
            "STYLE: 1A Doodle Stickman Full Color | PALETTE: warm amber, midnight blue",
            "VERIFIED_VIDEOS: ADEGAN_01.mp4 (10.006s)",
            "",
            "[SCENES]",
            '=== ADEGAN_01 | 0.00s-10.01s | VIDEO:ADEGAN_01.mp4 (10.006s) | Wide Shot | OVERLAY:"SALDO AMAN (tengah-atas)" ===',
            "NARASI: Hari pertama dimulai.",
            "VISUAL: @Kamu standing by desk",
            "EDITING: Video I2V Hook",
            "",
            '=== ADEGAN_02 | 10.01s-15.00s | IMAGE:ADEGAN_02.jpg | Close-Up | IN_IMAGE_TEXT:"Warga Takut" ===',
            "NARASI: Warga panik.",
            "VISUAL: Residents standing back [PROTECT TEXT: STATIC]",
            "EDITING: Zoom-in 5%",
        ])

        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "remotion_storyboard_lean.txt"
            p.write_text(lean_txt, encoding="utf-8")
            sb = load_storyboard_universal(p)

        self.assertEqual(sb["title"], "Uji Lean Loader")
        self.assertEqual(sb["media_inventory"]["source_dir"], r"C:\projects\episodes\Episode_Uji")
        self.assertEqual(sb["media_inventory"]["verified_videos"], ["ADEGAN_01"])
        self.assertEqual(len(sb["scenes"]), 2)
        self.assertTrue(sb["scenes"][0]["has_physical_video"])
        self.assertEqual(sb["scenes"][0]["text_overlay"], "OVERLAY: SALDO AMAN (tengah-atas)")
        self.assertEqual(sb["scenes"][0]["editing_notes"], "Video I2V Hook")
        self.assertFalse(sb["scenes"][1]["has_physical_video"])
        self.assertEqual(sb["scenes"][1]["text_overlay"], "TEKS_GAMBAR: Warga Takut")

        report = analyze_storyboard(sb, None, None)
        self.assertIn("ADEGAN_01", report["video_scenes"])
        self.assertEqual(len(report["overlays"]), 1)

    def test_validator_enforces_chronological_scene_presets_and_supports_unified_dossier_quote(self):
        good = {
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_06",
                    "presetId": "split-dossier",
                    "props": {
                        "topBadge": "HARI 1",
                        "title": "STATUS",
                        "bullets": [{"icon": "wallet", "text": "Saldo aman"}],
                        "bottomPill": "OK",
                    },
                },
                {
                    "sceneId": "ADEGAN_11",
                    "presetId": "split-quote",
                    "props": {"topBadge": "REFLEKSI", "quoteText": "Satu langkah kecil."},
                },
            ]
        }
        res_ok = validate_effects_bundle(good, _sample_storyboard(), _sample_whisper())
        self.assertTrue(res_ok["valid"], msg=f"Unexpected errors: {res_ok['errors']}")

        bad_order = {
            "scenePresets": [
                {"sceneId": "ADEGAN_25", "presetId": "risk-gauge-needle", "props": {"eyebrow": "RISIKO"}},
                {"sceneId": "ADEGAN_06", "presetId": "split-quote", "props": {"quoteText": "Mundur"}},
            ]
        }
        res_bad = validate_effects_bundle(bad_order, _sample_storyboard(), _sample_whisper())
        self.assertFalse(res_bad["valid"])
        self.assertIn("kronologis", "\n".join(res_bad["errors"]).lower())

    def test_density_advisory_tiers_and_non_blocking_warnings(self):
        # 1. Episode Mid (4 menit = 240s, 24 adegan x 10s) dengan hanya 1 preset -> under-animated + dead-zone warning (tetap non-blocking)
        mid_scenes = [
            {"id": f"ADEGAN_{i:02d}", "media_mode": "still", "duration": 10.0, "narrative": f"Adegan {i}"}
            for i in range(1, 25)
        ]
        mid_sb = {"title": "Uji Mid", "aspect_ratio": "16:9", "scenes": mid_scenes}
        sparse_fx = {
            "heroHook": {"enabled": True, "style": "cinematic-3tier", "headline": "HOOK"},
            "scenePresets": [
                {"sceneId": "ADEGAN_02", "presetId": "split-quote", "props": {"quoteText": "Satu-satunya preset."}},
            ],
        }
        report_sparse = evaluate_animation_density(sparse_fx, mid_sb)
        self.assertEqual(report_sparse["tier"], "mid")
        self.assertEqual(report_sparse["total_presets"], 2)  # heroHook + 1 scenePreset
        self.assertTrue(any("di bawah target" in w.lower() for w in report_sparse["warnings"]))
        self.assertTrue(any("dead-zone" in w.lower() for w in report_sparse["warnings"]))

        # Pastikan validate_effects_bundle tetap valid=True (non-blocking) namun membawa warnings & density_report
        res_sparse = validate_effects_bundle(sparse_fx, mid_sb)
        self.assertTrue(res_sparse["valid"])
        self.assertIn("warnings", res_sparse)
        self.assertIn("density_report", res_sparse)
        self.assertGreaterEqual(len(res_sparse["warnings"]), 1)

        # 2. Episode Short (90s, 9 adegan x 10s) dengan 4 preset terdistribusi seimbang (~44% layar) -> 0 warning
        short_scenes = [
            {"id": f"ADEGAN_{i:02d}", "media_mode": "still", "duration": 10.0, "narrative": f"Adegan {i}"}
            for i in range(1, 10)
        ]
        short_sb = {"title": "Uji Short", "aspect_ratio": "16:9", "scenes": short_scenes}
        balanced_fx = {
            "heroHook": {"enabled": True, "style": "cinematic-3tier", "headline": "HOOK"},
            "scenePresets": [
                {"sceneId": "ADEGAN_02", "presetId": "split-quote", "props": {"quoteText": "A"}},
                {"sceneId": "ADEGAN_05", "presetId": "risk-gauge-needle", "props": {"eyebrow": "B"}},
                {"sceneId": "ADEGAN_08", "presetId": "kinetic-stat-counter", "props": {"eyebrow": "C"}},
            ],
        }
        report_ok = evaluate_animation_density(balanced_fx, short_sb)
        self.assertEqual(report_ok["tier"], "short")
        self.assertEqual(report_ok["total_presets"], 4)
        self.assertEqual(report_ok["warnings"], [])

        # 3. Episode Short dengan 80% layar penuh preset -> over-animated warning (> 65%)
        crowded_fx = {
            "scenePresets": [
                {"sceneId": "ADEGAN_01", "endSceneId": "ADEGAN_04", "presetId": "split-quote", "props": {"quoteText": "A"}},
                {"sceneId": "ADEGAN_05", "endSceneId": "ADEGAN_08", "presetId": "risk-gauge-needle", "props": {"eyebrow": "B"}},
            ]
        }
        report_crowded = evaluate_animation_density(crowded_fx, short_sb)
        self.assertTrue(any("visual fatigue" in w.lower() or "65%" in w for w in report_crowded["warnings"]))

    def test_pack_preset_bundle_creates_valid_zip_and_rejects_unsafe_imports(self):
        import zipfile
        from pack_preset_bundle import pack_bundle  # type: ignore

        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            fx_path = root / "storyboard_effects.json"
            fx_path.write_text(json.dumps({"scenePresets": []}), encoding="utf-8")

            preset_dir = root / "staging" / "tectonic-strata-uplift"
            preset_dir.mkdir(parents=True)
            (preset_dir / "preset.meta.json").write_text(
                json.dumps(
                    {
                        "id": "tectonic-strata-uplift",
                        "name": "Tectonic Strata Uplift",
                        "category": "data-viz",
                        "description": "Pengangkatan lempeng tektonik.",
                        "bestFor": "Geologi",
                        "componentName": "TectonicStrataUpliftScene",
                        "durationInFrames": 150,
                        "thumbnailFrame": 105,
                        "sampleProps": {"title": "TEKTONIK"},
                    }
                ),
                encoding="utf-8",
            )
            (preset_dir / "TectonicStrataUpliftScene.tsx").write_text(
                "import React from 'react';\n"
                "import { PresetCanvas } from '../../presets/sdk';\n"
                "export const TectonicStrataUpliftScene: React.FC = () => <PresetCanvas />;\n"
                "export default TectonicStrataUpliftScene;\n",
                encoding="utf-8",
            )

            out_zip = root / "episode_remotion_bundle.zip"
            res = pack_bundle(root / "staging", out_zip, fx_path)
            self.assertTrue(res["ok"], msg=f"Unexpected errors: {res.get('errors')}")
            self.assertTrue(out_zip.exists())
            with zipfile.ZipFile(out_zip, "r") as zf:
                names = set(zf.namelist())
                self.assertIn("storyboard_effects.json", names)
                self.assertIn("presets/tectonic-strata-uplift/preset.meta.json", names)
                self.assertIn("presets/tectonic-strata-uplift/TectonicStrataUpliftScene.tsx", names)

            # Uji penolakan import berbahaya (node:fs)
            bad_dir = root / "bad_staging" / "evil-preset"
            bad_dir.mkdir(parents=True)
            (bad_dir / "preset.meta.json").write_text(
                json.dumps(
                    {
                        "id": "evil-preset",
                        "name": "Evil",
                        "category": "data-viz",
                        "description": "Bad",
                        "bestFor": "None",
                        "componentName": "EvilPresetScene",
                        "sampleProps": {},
                    }
                ),
                encoding="utf-8",
            )
            (bad_dir / "EvilPresetScene.tsx").write_text(
                "import fs from 'fs';\nexport const EvilPresetScene = () => null;\n",
                encoding="utf-8",
            )
            res_bad = pack_bundle(root / "bad_staging", root / "bad.zip", None)
            self.assertFalse(res_bad["ok"])
            self.assertTrue(any("fs" in e for e in res_bad["errors"]))

    def test_v190_split_stat_quote_and_display_mode_validation(self):
        """Preset resmi #34 split-stat-quote dan displayMode non-blocking harus lolos, displayMode invalid ditolak."""
        storyboard = {
            "title": "Uji v1.9.0",
            "scenes": [
                {"id": "COVER", "is_cover": True, "start": 0, "end": 4, "narrative": "Cover"},
                {"id": "ADEGAN_001", "start": 4, "end": 10, "narrative": "Potongan dua kilogram per karung untuk transport."},
                {"id": "ADEGAN_002", "start": 10, "end": 16, "narrative": "Data atmosfer berubah."},
            ],
        }
        whisper = {
            "duration": 12.0,
            "words": [
                {"word": "Potongan", "start": 0.2, "end": 0.6},
                {"word": "Data", "start": 6.2, "end": 6.6},
            ],
        }
        valid_fx = {
            "heroHook": {"style": "none"},
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_001",
                    "presetId": "split-stat-quote",
                    "props": {
                        "eyebrow": "KABAR BEREDAR",
                        "bigStat": "-2 KG",
                        "quoteText": "Untuk uang transport.",
                    },
                },
                {
                    "sceneId": "ADEGAN_002",
                    "presetId": "dual-sensor-attenuation",
                    "displayMode": "split-left-media",
                    "props": {"title": "DISKRIPANSI"},
                },
            ],
        }
        res_ok = validate_effects_bundle(valid_fx, storyboard, whisper)
        self.assertTrue(res_ok["valid"], msg=f"Unexpected errors: {res_ok['errors']}")

        bad_fx = {
            "heroHook": {"style": "none"},
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_002",
                    "presetId": "dual-sensor-attenuation",
                    "displayMode": "broken-mode",
                    "props": {},
                }
            ],
        }
        res_bad = validate_effects_bundle(bad_fx, storyboard, whisper)
        self.assertFalse(res_bad["valid"])
        self.assertTrue(any("displayMode" in e for e in res_bad["errors"]))

    def test_v200_style_profile_and_three_new_presets(self):
        """styleProfile valid + 3 preset baru (#35-#37) harus lolos; styleProfile invalid ditolak."""
        storyboard = {
            "title": "Uji v2.0.0",
            "scenes": [
                {"id": "COVER", "is_cover": True, "start": 0, "end": 4, "narrative": "Cover"},
                {"id": "ADEGAN_001", "start": 4, "end": 10, "narrative": "Hari keenam belas sumur tua."},
                {"id": "ADEGAN_002", "start": 10, "end": 16, "narrative": "Beli beras dua puluh kilo dan kacang hijau."},
                {"id": "ADEGAN_003", "start": 16, "end": 22, "narrative": "Bubur jauh lebih hemat daripada nasi."},
            ],
        }
        whisper = {
            "duration": 18.0,
            "words": [
                {"word": "beras", "start": 6.5, "end": 7.0},
                {"word": "kacang", "start": 9.0, "end": 9.5},
                {"word": "bubur", "start": 12.5, "end": 13.0},
                {"word": "nasi", "start": 15.0, "end": 15.5},
            ],
        }
        valid_fx = {
            "styleProfile": {
                "visualSignature": "editorial-clean",
                "pacingProfile": "balanced-explainer",
            },
            "heroHook": {"style": "none"},
            "scenePresets": [
                {
                    "sceneId": "ADEGAN_001",
                    "presetId": "chapter-corner-stamp",
                    "props": {"dayLabel": "HARI KE-16", "title": "SUMUR TUA"},
                },
                {
                    "sceneId": "ADEGAN_002",
                    "presetId": "corner-glass-checklist",
                    "props": {
                        "title": "BELANJA",
                        "items": [
                            {"text": "Beras 20 kg", "style": "check", "triggerKeyword": "beras"},
                            {"text": "Kacang hijau", "style": "check", "triggerKeyword": "kacang"},
                        ],
                    },
                },
                {
                    "sceneId": "ADEGAN_003",
                    "presetId": "split-metric-bars",
                    "props": {
                        "eyebrow": "EFISIENSI",
                        "title": "BUBUR VS NASI",
                        "bars": [
                            {"label": "Bubur", "valueLabel": "3x", "percent": 90, "triggerKeyword": "bubur"},
                            {"label": "Nasi", "valueLabel": "1x", "percent": 35, "triggerKeyword": "nasi"},
                        ],
                    },
                },
            ],
        }
        res_ok = validate_effects_bundle(valid_fx, storyboard, whisper)
        self.assertTrue(res_ok["valid"], msg=f"Unexpected errors: {res_ok['errors']}")
        self.assertEqual(res_ok["cue_sync"]["matched"], 4)

        bad_fx = {
            "styleProfile": {"visualSignature": "unknown-sig", "pacingProfile": "turbo-max"},
            "heroHook": {"style": "none"},
            "scenePresets": [],
        }
        res_bad = validate_effects_bundle(bad_fx, storyboard, whisper)
        self.assertFalse(res_bad["valid"])
        self.assertTrue(any("visualSignature" in e for e in res_bad["errors"]))
        self.assertTrue(any("pacingProfile" in e for e in res_bad["errors"]))


if __name__ == "__main__":
    unittest.main()
