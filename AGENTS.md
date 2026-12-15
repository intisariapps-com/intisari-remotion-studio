# AGENTS.md — `intisari-remotion-studio`

Panduan sistem operasi universal untuk seluruh AI coding agent (**Antigravity, OpenAI Codex, Claude Code, Gemini CLI, Cursor**) yang bekerja pada repositori publik ini.

---

## 1. Sumber Kebenaran Wajib (Baca Sebelum Mengubah Kode atau Membuat Episode)

1. **Penyutradaraan Naratif (Anti-Random Preset)**: [`.agents/skills/remotion-narrative-director/SKILL.md`](.agents/skills/remotion-narrative-director/SKILL.md) — *Zero Forced Preset Rule*, *Semantic Fit Gate*, dan *Anti-Pattern Matrix*.
2. **Inovasi Animasi & Ekspansi Katalog (Anti-Monoton)**: [`.agents/skills/remotion-animation-inventor/SKILL.md`](.agents/skills/remotion-animation-inventor/SKILL.md) — *Fresh Animation Audit* tiap episode, *Zero Consecutive Same Style*, dan protokol registrasi preset baru ke `PRESET_REGISTRY` + `presets-gallery/`.
3. **Standar Perakitan Storyboard & Alur Kerja**: [`.agents/skills/remotion-storyboard-assembler/SKILL.md`](.agents/skills/remotion-storyboard-assembler/SKILL.md) — prioritas *Video-over-Image*, Multi-Scene Span (`endSceneId`), Whisper Cue Sync (`triggerKeyword`), Corner HUD, Selective Subtitles, dan aturan *Studio-First*.
4. **Standar Video Cepat 9:16 (`/new-story`)**: [`.agents/skills/remotion-audio-pipeline/SKILL.md`](.agents/skills/remotion-audio-pipeline/SKILL.md), [`.agents/skills/remotion-story-scaffolder/SKILL.md`](.agents/skills/remotion-story-scaffolder/SKILL.md), & [`.agents/skills/remotion-visual-consistency/SKILL.md`](.agents/skills/remotion-visual-consistency/SKILL.md).
5. **Katalog Preset Resmi (37 Preset, 6 Kategori)**: [`docs/PRESET_CATALOG.md`](docs/PRESET_CATALOG.md) & [`src/presets/registry.ts`](src/presets/registry.ts).

---

## 2. Aturan Arsitektur Mutlak

1. **Pemisahan Engine vs Data Episode (Zero-Hardcode)**:
   - Kode React di `src/` **DILARANG** berisi hardcode teks cerita episode tertentu.
   - Konfigurasi spesifik episode (`styleProfile`, `heroHook`, `scenePresets`, `cornerHud`, `subtitlePolicy`, `audioDesign`) wajib disimpan di `<folder_episode>/storyboard_effects.json`.
   - `public/storyboard`, `public/audio-library`, `public/data/storyboard_manifest.json`, dan `out/` adalah slot kerja lokal yang dikecualikan di `.gitignore`.
2. **Batas Modularitas `< 1.000` Baris per Berkas**:
   - Setiap berkas kode (`.ts`, `.tsx`, `.mjs`, `.py`) wajib dijaga ramping di bawah 1.000 baris.
3. **TDD Gatekeeper & TypeScript Clean**:
   - Setiap perubahan logika/resolver/preset wajib disertai unit test terisolasi di `tests/*.test.mjs`.
   - Wajib lulus `npx tsc --noEmit` (`0 error`) dan `npm test` (`100% pass`) sebelum commit.
4. **Studio-First (Tanpa Auto-Render MP4 Episode)**:
   - Saat merakit episode baru, jalankan `prepare:storyboard` + `npm test` lalu arahkan pengguna untuk review di Remotion Studio (`npm run start`). Render MP4 penuh hanya dijalankan atas permintaan eksplisit pengguna.
   - **Pengecualian**: saat menambah atau mengubah preset katalog, langsung render preview galeri khusus preset tersebut via `npm run render:presets-gallery -- --only=<preset-id>`.

---

## 3. Daftar Quick Workflows (`.agents/workflows/`)

| Workflow | Fungsi |
| :--- | :--- |
| `/new-story` | Buat video vertikal 9:16 baru dari naskah mentah (TTS `edge-tts` + BGM + manifest + test). |
| `/render-story` | Validasi manifest/audio + TDD gatekeeper + render `StoryVideo` 9:16 ke MP4. |
| `/new-storyboard` | Rakit `storyboard_effects.json` untuk folder episode dokumenter + `prepare:storyboard` + buka Studio. |
| `/render-video` | Pilih & jalankan mode render (*Smoke 15s / Presets Only / Lokal Sequential Chunk / Modal Cloud*). |
| `/new-preset` | Buat preset baru kompatibel `src/presets/sdk.tsx`, daftarkan ke katalog, test, & render preview `--only`. |
| `/install-preset` | Pasang bundel preset `.zip` via `npm run install:preset` dengan Sandbox Guard & verifikasi PNG. |
| `/sync-docs` | Selaraskan `PRESET_CATALOG.md`, `ANIMATION_FIRST_SCRIPT_FORMULA.md`, dan `README.md`. |
