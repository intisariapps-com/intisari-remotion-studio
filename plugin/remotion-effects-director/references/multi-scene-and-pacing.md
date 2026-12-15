# Multi-Scene Spanning, Cue Sync & Pacing Rules

1. **Multi-Scene Span (`endSceneId`) & Anti-HeroHook-Collision**:
   - Apabila 1 gagasan narasi tersebar di 2–6 adegan berurutan (mis. daftar 3 pengeluaran di `ADEGAN_11..16`, atau perbandingan `ADEGAN_19..21`), wajib cantumkan `endSceneId` pada `dossierCards[]`, `quoteCards[]`, atau `scenePresets[]`.
   - `endSceneId` harus berada **setelah** `sceneId`, tidak boleh menyerap adegan `video`, dan tidak boleh tumpang tindih (*overlap*) dengan blok preset lain.
   - **Jeda Bersih Setelah `heroHook`**: Preset/overlay/dossier/quote pada adegan pembuka yang tumpang tindih dengan durasi `heroHook` (`durationInFrames`, default `90`–`145`) wajib memiliki sisa durasi **minimal `36` frames (`1,2` detik)** setelah `heroHook` berakhir (mis. gunakan `endSceneId: "ADEGAN_02"` atau mulai di `ADEGAN_02+`).
2. **Whisper Cue Sync (`triggerKeyword`)**:
   - Setiap bullet (`dossierCards`), kartu (`split-feed`), atau node (`timeline-tracker`) wajib mencantumkan `triggerKeyword` (2–3 kata unik yang **benar-benar ada di `whisper_transcript.json`** pada rentang frame adegan/span tersebut).
   - Engine mendukung normalisasi angka Indonesia↔digit (`"lima puluh"` ↔ `"50"`) dan fuzzy Levenshtein `<= 2`, namun `effects_validator.py` mensyaratkan **0 fallback**!
3. **Matriks Kepadatan Animasi & Arsitektur 3 Lapisan (*Anti Visual Fatigue*)**:
   Gunakan standar kepadatan berbasis durasi agar video kaya visual tanpa membuat mata penonton lelah:

   | Tier Durasi Episode | Interval Preset Utama | Target Total Preset (`heroHook` + `scenePresets`) | Porsi Layar Grafis (Macro) | Kuota Inovasi Preset Baru (`proposedNewPresets`) | Batas Celah Kosong (*Max Gap*) |
   | :--- | :--- | :---: | :---: | :---: | :---: |
   | **Short (`<= 2` menit)** | Tiap **15 – 25 detik** | **4 – 6 preset** | 40% – 50% | **1 – 2 preset baru** | `<= 30` detik |
   | **Mid (`3 – 6` menit)** | Tiap **25 – 40 detik** | **7 – 11 preset** | 35% – 45% | **1 – 3 preset baru** | `<= 45` detik |
   | **Long (`7 – 15` menit)** | Tiap **35 – 55 detik** | **12 – 18 preset** | 30% – 45% | **2 – 4 preset baru** | `<= 60` detik |

   - **Macro (35%–45% durasi):** `scenePresets[]` dengan rentang `endSceneId` (2–4 adegan, 6–15 detik per preset), tersebar merata di **Opening**, **Setup**, **Escalation**, dan **Climax** (*Act Coverage*).
   - **Micro (tiap 3–6 detik):** Bullet/node sinkron Whisper (`triggerKeyword`), `CornerStatusHud`, *selective lower-left subtitle*, dan `overlayStyleOverrides[]` bervariasi pada penanda waktu.
   - **Breathing Room (55%–65% durasi):** Momen emosional, transisi cerita, atau klip video `.mp4` sinematik sengaja dibiarkan bersih tanpa kotak grafis berat. Hindari porsi layar grafis `> 65%` (*visual fatigue*).
   - `tools/effects_validator.py` memancarkan *non-blocking advisory warning* jika total preset di bawah target tier, porsi layar grafis `> 65%`, atau ada *dead-zone gap* melebihi batas tier.
4. **Audio Design**:
   - Gunakan **hanya ID resmi** dari `available_assets_index_*.txt`. Aktifkan `presetAutoSfx: true` dan pasang 4–8 `sfxCues[]` di momen transisi babak, angka kritis, atau notifikasi.
