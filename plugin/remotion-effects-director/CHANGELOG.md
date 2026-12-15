# Changelog — `remotion-effects-director`

## [1.8.1] - 2026-12-14
- Menyelaraskan katalog resmi menjadi **33 preset resmi** di `SKILL.md`, `references/preset-catalog-22.md`, `references/schema-storyboard-effects.json`, dan `tools/effects_validator.py` (menambahkan `elevator-dispatch-router`, `atmospheric-curtain-opacity`, dan `dual-sensor-attenuation`).
- Menegaskan kontrak prop kunci untuk mencegah mismatch JSON di Studio: `heroHook.durationInFrames` (`120–150` frames), kewajiban `subtitlePolicy` (`emphasis-only` / `lower-left-pill`), `risk-gauge-needle.statusBadge` (1–3 kata singkat), `survival-hud-bars` (`dayBadge` + `items[]`), `timeline-tracker` (`nodes[]`), dan `split-quote.dayCounter`.
- Memperbarui `references/preset-sdk-contract.md` dengan dokumentasi dukungan prop `style?: React.CSSProperties` & `className?: string` (flexbox column) pada `<PresetCanvas>`.

## [1.8.0] - 2026-12-14
- Menambahkan dukungan **ZIP Preset Bundle Siap Pasang** untuk Gemini Web & Claude Web:
  - Menambahkan **`references/preset-sdk-contract.md`**: kontrak tunggal `../../presets/sdk` (`PresetCanvas`, `SceneIcon`, `clamp`, `easeOut`, `FONT_DISPLAY`, `FONT_BODY`, `PALETTE`, `getRevealFrame`), skema `preset.meta.json`, dan daftar putih *Import Sandbox Guard*.
  - Menambahkan **`tools/pack_preset_bundle.py`**: memvalidasi metadata + audit import `.tsx` lalu mengemas `storyboard_effects.json` + seluruh `presets/<id>/` ke 1 arsip `<Episode>_remotion_bundle.zip` siap pasang oleh `npm run install:preset` (atau menu `[i]` di `npm run studio`).
- Memperbarui `SKILL.md` dan `references/animation-inventor-bridge.md` agar memprioritaskan output ZIP Preset Bundle saat Python sandbox aktif (dengan fallback `proposedNewPresets[]` bila tanpa sandbox).
- Menambahkan unit test TDD `test_pack_preset_bundle_creates_valid_zip_and_rejects_unsafe_imports` (`15/15` pass).

## [1.7.0] - 2026-12-14
- Menambahkan **Matriks Kepadatan Animasi Berbasis Durasi (*Duration-Scaled Density Budget*)** & **Arsitektur 3 Lapisan (*Macro 35–45% · Micro 3–6s · Breathing Room 55–65%*)** di `SKILL.md` dan `references/multi-scene-and-pacing.md`:
  - **Short (`<= 2` menit):** 4–6 preset, kuota inovasi 1–2 preset baru, *Max Gap* `<= 30s`.
  - **Mid (`3–6` menit):** 7–11 preset, kuota inovasi 1–3 preset baru, *Max Gap* `<= 45s`.
  - **Long (`7–15` menit):** 12–18 preset, kuota inovasi 2–4 preset baru, *Max Gap* `<= 60s`.
- Memperbarui `references/animation-inventor-bridge.md` ke **31 preset resmi** dengan kuota audit inovasi proporsional durasi (tidak berhenti di 1 preset pertama).
- Menambahkan **`evaluate_animation_density()`** (*non-blocking advisory warning*) di `tools/effects_validator.py` untuk melaporkan `density_report` dan `warnings` apabila total preset di bawah target tier, porsi layar grafis `> 65%` (*visual fatigue*), atau terdapat *dead-zone gap* panjang.
- Menambahkan unit test TDD `test_density_advisory_tiers_and_non_blocking_warnings` di `tools/test_plugin_tools.py` (`14/14` pass).

## [1.6.1] - 2026-12-14
- Menerapkan **Unified Chronological `scenePresets[]`**: seluruh preset termasuk `split-dossier` & `split-quote` kini dapat ditulis dalam 1 array `scenePresets[]` berurutan kronologis sesuai alur narasi (tetap 100% backward-compatible dengan `dossierCards[]`/`quoteCards[]` lama).
- Menambahkan guard urutan kronologis menaik pada `scenePresets[]` serta validasi `split-dossier` (batas 4 bullets, ikon resmi, Whisper Cue Sync) di `tools/effects_validator.py`.
- Menambahkan preset #31 `elevator-dispatch-router` ke `OFFICIAL_PRESETS` & `schema-storyboard-effects.json` (`31` preset resmi).
- Menambahkan dukungan header `CHARACTER_TAGS:` & tag `@Nama` di `tools/storyboard_loader.py` dan `SKILL.md` (karakter hadir di adegan, detail fisik dipangkas untuk hemat token).
- Menambahkan kontrak kontrol audio aset video (`videoAudioEnabled: true`, `videoAudioVolume: 0.8`, `videoAudioOverrides[]`) dan `sfxGain` pada `schema-storyboard-effects.json` & `SKILL.md`.
- Menambahkan unit test `test_validator_enforces_chronological_scene_presets_and_supports_unified_dossier_quote` (`13/13` pass).

## [1.6.0] - 2026-12-14
- Menambahkan **`tools/storyboard_loader.py` (`load_storyboard_universal`)** agar `tools/pre_flight_analyzer.py` dan `tools/effects_validator.py` mendukung **kedua format input** secara otomatis: `remotion_storyboard_lean.txt` (v1/v2, hemat ~85% token) maupun `Storyboard_*.json`.
- Memperbarui `SKILL.md` untuk mengenali `SOURCE_DIR:` (TXT) & `media_inventory.source_dir` (JSON) agar perintah `npm run prepare:storyboard -- --source "<path>"` tercetak siap copy-paste tanpa placeholder `<path_folder_episode>`.
- Memisahkan dukungan semantik `OVERLAY:` (target animasi Remotion) vs `IN_IMAGE_TEXT:` + `[PROTECT TEXT: STATIC]` (teks tercetak di gambar), `VIDEO:` vs `IMAGE:`, `EDITING:`, dan `STYLE:` di header.
- Menambahkan unit test `test_universal_loader_supports_remotion_lean_txt_v2` di `tools/test_plugin_tools.py` (`12/12` pass).

## [1.5.0] - 2026-12-14
- Ekspansi katalog dari `26` → **`30` preset resmi**: menambahkan 4 preset Gelombang 3 (`evidence-board-strings`, `milestone-ladder-climb`, `risk-gauge-needle`, `split-before-after-wipe`) di `OFFICIAL_PRESETS`, `references/preset-catalog-22.md`, dan `references/schema-storyboard-effects.json`.
- Memperluas validator & simulator Whisper Cue Sync di `tools/effects_validator.py` untuk mendukung validasi `icon` + `triggerKeyword` pada `evidence-board-strings.cards[]` serta `milestone-ladder-climb.steps[]`.
- Menambahkan unit test `test_validator_accepts_wave3_presets` di `tools/test_plugin_tools.py` (`11/11` pass).

## [1.4.0] - 2026-12-14
- Menambahkan protokol **Blueprint Bridge** (`references/animation-inventor-bridge.md`) agar plugin secara proaktif melakukan *Fresh Animation Audit* tiap episode baru dan menghasilkan blueprint terstruktur `proposedNewPresets[]` + perintah render preview 5 detik (`npm run render:presets-gallery -- --only=<id>`) untuk agent lokal.
- Memperbarui `references/schema-storyboard-effects.json`, `SKILL.md`, dan `tools/effects_validator.py` untuk memvalidasi `proposedNewPresets[]` (`kebab-case`, non-duplikat preset resmi, kategori valid, non-video target, `visualLayout` & `animationTimeline` wajib) dan melaporkannya di output JSON (`proposed_presets`).
- Menambahkan unit test `test_validator_validates_proposed_new_presets` di `tools/test_plugin_tools.py` (`10/10` pass).

## [1.3.0] - 2026-12-14
- Ekspansi katalog dari `22` → **`26` preset resmi**: menambahkan 4 preset Gelombang 2 (`chat-message-thread`, `split-checklist`, `funnel-drop-viz`, `payslip-deduction-card`) di `OFFICIAL_PRESETS`, `references/preset-catalog-22.md`, dan `references/schema-storyboard-effects.json`.
- Memperluas simulator Whisper Cue Sync di `tools/effects_validator.py` untuk mendukung `messages[]`, `items[]`, `stages[]`, `deductions[]`, `steps[]`, dan `nodes[]`.
- Menambahkan test `test_validator_accepts_wave2_presets` di `tools/test_plugin_tools.py` (`9/9` pass).

## [1.2.1] - 2026-12-14
- Menambahkan rule **Anti-HeroHook-Collision** di `tools/effects_validator.py` dan `references/multi-scene-and-pacing.md`: menolak preset/dossier/quote/overlay pada adegan pembuka bila sisa durasinya setelah `heroHook.durationInFrames` kurang dari `36 frames` (`1,2 detik`).
- Menambahkan unit test `test_validator_rejects_hero_hook_opening_collision_with_short_remainder` di `tools/test_plugin_tools.py` (`8/8` pass).

## [1.2.0] - 2026-12-14
- Kontrak Ikon Resmi di `references/preset-catalog-22.md`, `references/schema-storyboard-effects.json`, dan `tools/effects_validator.py`: menerima emoji Unicode atau salah satu dari **33 token kebab-case resmi (`SUPPORTED_ICON_TOKENS`) + 13 alias** untuk `dossierCards[].bullets[].icon`, `split-feed.contextIcon`, `cornerHud.milestones[].icon`, dan `subtitlePolicy.emphasisCallouts[].icon` (menolak nama ikon bebas di luar daftar).
- Validasi ketat `clock-analog-sweep`: menolak `hoursElapsed` non-numerik atau `<= 0` (wajib angka positif, bukan string `"05:45"` / `"3 JAM"`).
- Batas maksimal **4 bullets** pada `dossierCards[]` (sesuai kapasitas Engine `<SplitDossierScene />`) serta panduan `timeline-tracker.nodes[].status` wajib teks pendek (`"DONE"`, `"ACTIVE"`, dll.).
- Menambahkan unit test regresi di `tools/test_plugin_tools.py` (7/7 pass).

## [1.1.0] - 2026-12-14
- Rilis perdana plugin modular lintas-platform (Gemini Web, Antigravity, Codex, Claude Code).
- Dukungan penuh **22 preset resmi** (termasuk `domino-cascade` dan `kinetic-center-title`).
- Dukungan penuh `overlayStyleOverrides[]` (5 varian sinematik anti-monoton + anti-duplikasi `CornerHUD`).
- Guard prop wajib **seluruh 6 preset `clock-*`**.
- `pre_flight_analyzer.py` dilengkapi ekstraksi `OVERLAY:` & audit gap `TEKS_GAMBAR:` terhadap `image_prompt`.
- `effects_validator.py` dilengkapi simulator Fuzzy + Angka Whisper Cue Sync (`0 fallback`) dan verifikasi katalog 329 ID `Audio_Library`.
