"""Unit test terisolasi untuk scripts/studio_launcher.py."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from studio_launcher import build_action_commands, scan_remotion_projects
from studio_preflight import (
    HardwareSpecs,
    estimate_render_duration,
    format_duration_human,
    inspect_manifest_preflight,
    update_audio_design_field,
)


class TestStudioLauncher(unittest.TestCase):
    def test_scan_remotion_projects_filters_system_dirs_and_detects_ready_vs_raw(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)

            # 1. Folder sistem -> wajib diabaikan
            (root / "app_data").mkdir()
            (root / "app_data" / "meta.json").write_text("{}", encoding="utf-8")
            (root / "CapCut Drafts").mkdir()

            # 2. Proyek SIAP Remotion (dengan 2 scenePresets + 1 proposedNewPresets)
            ep_ready = root / "Episode_Siap"
            ep_ready.mkdir()
            (ep_ready / "Episode_Siap.json").write_text('{"title":"Siap","scenes":[]}', encoding="utf-8")
            (ep_ready / "vo.wav").write_bytes(b"RIFF")
            (ep_ready / "whisper_transcript.json").write_text("{}", encoding="utf-8")
            (ep_ready / "storyboard_effects.json").write_text(
                json.dumps(
                    {
                        "heroHook": {"style": "cinematic-3tier", "headline": "HOOK"},
                        "scenePresets": [{"sceneId": "ADEGAN_01", "presetId": "split-quote", "props": {}}],
                        "proposedNewPresets": [{"id": "new-preset"}],
                    }
                ),
                encoding="utf-8",
            )

            # 3. Proyek MENTAH (punya Storyboard JSON + audio, belum ada storyboard_effects.json)
            ep_raw = root / "Episode_Mentah"
            ep_raw.mkdir()
            (ep_raw / "Episode_Mentah.json").write_text('{"title":"Mentah","scenes":[]}', encoding="utf-8")
            (ep_raw / "vo.mp3").write_bytes(b"ID3")

            found = scan_remotion_projects(root, active_dir=ep_ready.resolve())
            self.assertEqual(len(found), 2)

            # Proyek siap harus di urutan pertama
            self.assertEqual(found[0].name, "Episode_Siap")
            self.assertTrue(found[0].is_ready_remotion)
            self.assertTrue(found[0].is_active)
            self.assertEqual(found[0].preset_count, 2)
            self.assertEqual(found[0].pending_proposed_count, 1)

            self.assertEqual(found[1].name, "Episode_Mentah")
            self.assertFalse(found[1].is_ready_remotion)
            self.assertFalse(found[1].is_active)

    def test_build_action_commands_bypasses_npm_cmd_for_special_chars_path(self):
        special_path = Path(r"C:\projects\episodes\Episode_Demo_(REVISI_V4_-_NASKAH_&_VISUAL)_e3f3")
        cmds_prepare = build_action_commands(special_path, "2", Path(r"C:\projects\intisari-remotion-studio"))
        self.assertEqual(len(cmds_prepare), 1)
        self.assertEqual(cmds_prepare[0][0], "node")
        self.assertIn(str(special_path), cmds_prepare[0])

        cmds_modal = build_action_commands(special_path, "3", Path(r"C:\projects\intisari-remotion-studio"))
        self.assertEqual(len(cmds_modal), 1)
        self.assertEqual(cmds_modal[0][0], "node")
        self.assertIn(str(special_path), cmds_modal[0])

    def test_estimate_render_duration_and_preflight_warnings_and_atomic_audio_edit(self):
        hw = HardwareSpecs("Test CPU", 12, 32.0, 18.0, "Test GPU")
        eta_local = estimate_render_duration(26954, 1920, 1080, 0, hw, target="local")
        eta_modal = estimate_render_duration(26954, 1920, 1080, 0, hw, target="modal")
        self.assertLess(eta_modal.max_sec, eta_local.min_sec)
        self.assertEqual(format_duration_human(692), "11m 32s")

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            manifest_path = root / "storyboard_manifest.json"
            effects_path = root / "storyboard_effects.json"
            manifest_path.write_text(
                json.dumps(
                    {
                        "title": "Uji Preflight",
                        "fps": 30,
                        "totalFrames": 3000,
                        "totalDuration": 100.0,
                        "resolution": {"width": 1920, "height": 1080},
                        "stats": {"videoScenes": 2, "imageScenes": 10},
                        "audioDesign": {"bgm": None, "sfxCues": []},
                        "scenes": [{"id": "ADEGAN_01", "mediaType": "video", "videoAudioVolume": 0}],
                    }
                ),
                encoding="utf-8",
            )
            effects_path.write_text(
                json.dumps({"heroHook": {"style": "cinematic-3tier"}, "proposedNewPresets": [{"id": "x"}]}),
                encoding="utf-8",
            )

            info = inspect_manifest_preflight(manifest_path, effects_path)
            self.assertEqual(info["bgm_id"], None)
            self.assertEqual(info["sfx_count"], 0)
            self.assertEqual(info["pending_blueprints"], 1)
            self.assertGreaterEqual(len(info["warnings"]), 4)

            updated = update_audio_design_field(
                effects_path,
                {"bgmId": "darkness-terminus-void-155133711", "presetAutoSfx": True, "videoAudioEnabled": True, "videoAudioVolume": 0.8},
            )
            self.assertEqual(updated["audioDesign"]["bgmId"], "darkness-terminus-void-155133711")
            self.assertTrue(updated["audioDesign"]["presetAutoSfx"])
            self.assertEqual(updated["heroHook"]["style"], "cinematic-3tier")


if __name__ == "__main__":
    unittest.main()
