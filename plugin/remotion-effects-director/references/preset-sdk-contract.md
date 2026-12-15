# Kontrak Preset SDK (`../../presets/sdk`) untuk Gemini Web & Claude Web

Saat membuat komponen preset animasi baru (`.tsx`) untuk engine **`intisari-remotion-studio` (`D:\REMOTIONAPPS`)**, WAJIB ikuti kontrak ini agar berkas langsung lulus **Import Sandbox Guard** dan `npx tsc --noEmit` saat pengguna memasang ZIP via `npm run install:preset` (atau menu `[i]` di `npm run studio`).

---

## 1. Daftar Putih Import (*Import Sandbox Guard*)
Hanya import berikut yang **DIIZINKAN** di dalam file `.tsx` preset kustom:
- `react`
- `remotion` (`useCurrentFrame`, `useVideoConfig`, `spring`, `interpolate`, `AbsoluteFill`, `Sequence`, dll.)
- `@remotion/*` (mis. `@remotion/paths`)
- `../../presets/sdk` *(WAJIB dipakai untuk kanvas, font, palet, ikon, dan helper math)*
- `../common/SceneIcon`
- `../../utils/*` (mis. `../../utils/wave3PresetMath`)

**DILARANG KERAS:** `fs`, `node:fs`, `child_process`, `http`, `https`, `fetch()`, `eval()`, `new Function()`, `process.env`, `require()`, `dangerouslySetInnerHTML`, atau path file lokal.

---

## 2. API yang Disediakan `../../presets/sdk` (SDK v2 — Visual-Aware)
```ts
import {
  PresetCanvas,        // responsif 16:9 & 9:16 + backgroundAssetPath + backdropMode?: 'transparent' | 'soft-scrim' | 'dark-stage' + scrimOpacity? + style? + className?
  SplitTiltedStage,    // panggung Zero-Box adaptif styleProfile: visualSignature?: 'editorial-clean' | 'fullbleed-scrim' | 'tilted-storycard' + mediaSide?: 'right'|'left' + cornerBadge + particles?: 'snow'|'dust'|'embers'|'none'
  SceneIcon,           // <SceneIcon icon="flame" size={28} color="#f59e0b" /> (emoji Unicode atau token Lucide resmi)
  clamp,               // clamp(v, lo = 0, hi = 1)
  easeOut,             // cubic easeOut(t)
  easeInOut,           // quadratic easeInOut(t)
  parseFirstNumber,    // 'Rp 5,5 jt' -> 5.5
  replaceFirstNumber,  // replaceFirstNumber('Rp 5 jt', 8.6) -> 'Rp 9 jt'
  getRevealFrame,      // getRevealFrame(revealFrames, index, fallbackFrame)
  FONT_DISPLAY,        // "'Oswald', 'Impact', 'Arial Narrow', sans-serif"
  FONT_BODY,           // "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif"
  PALETTE,             // { bg, bgElevated, surface, border, textPrimary, textSecondary, textMuted, accentBlue, accentAmber, accentRed, accentGreen }
  type PresetSceneBaseProps,
  type SdkBackdropMode,
  type SplitTiltedMediaSide,
} from '../../presets/sdk';
```

### Aturan Wajib *Visual-First Transparency* saat Menulis Preset Baru
1. **Jangan Menggelapkan Visual Secara Paksa:** Jika preset ditujukan untuk adegan berilustrasi kaya (`VISUAL` / `image_prompt` kuat), gunakan **`<PresetCanvas backdropMode="transparent" />`** (ilustrasi 100% terang & utuh, lalu beri gradien lokal hanya di belakang teks/HUD) atau **`backdropMode="soft-scrim"`** (`brightness: 0.86`, scrim ringan).
2. **Gunakan `<SplitTiltedStage />` untuk Pola Combinatorial Zero-Box:** Bila menggabungkan metrik/kutipan/daftar fakta dengan ilustrasi lokasi yang ingin tetap dominan (~57%), bungkus dengan `<SplitTiltedStage assetPath={backgroundAssetPath} mediaSide="right" cornerBadge="HARI 90" particles="snow">{/* Zero-Box Typography */}</SplitTiltedStage>`.

---

## 3. Struktur Wajib Folder Staging & `preset.meta.json`
Untuk setiap preset baru, buat folder `staging/<preset-id>/` berisi tepat 2 berkas:
1. **`preset.meta.json`**:
```json
{
  "id": "tectonic-strata-uplift",
  "name": "Tectonic Strata Uplift",
  "category": "data-viz",
  "description": "Visualisasi pengangkatan lapisan sedimen tektonik bertahap dengan label era geologi.",
  "bestFor": "Geologi, sejarah bumi, perubahan lapisan waktu.",
  "componentName": "TectonicStrataUpliftScene",
  "durationInFrames": 150,
  "thumbnailFrame": 105,
  "sampleProps": {
    "eyebrow": "GEOLOGI NUSANTARA",
    "title": "PENGANGKATAN DARATAN",
    "layers": [
      { "label": "ERA KAPUR", "detail": "120 Juta Tahun Lalu", "color": "#38bdf8" },
      { "label": "PENGANGKATAN", "detail": "Daratan Muda Terbentuk", "color": "#f59e0b" }
    ]
  }
}
```
2. **`<componentName>.tsx`** (wajib punya **named export** `export const <componentName>: React.FC<...>` + `export default <componentName>;` dan 0% hardcode teks episode tertentu):
```tsx
import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  PresetCanvas,
  SceneIcon,
  FONT_DISPLAY,
  FONT_BODY,
  PALETTE,
  type PresetSceneBaseProps,
} from '../../presets/sdk';

export interface MyPresetProps extends PresetSceneBaseProps {
  title?: string;
  subtitle?: string;
}

export const MyCustomScene: React.FC<MyPresetProps> = ({
  backgroundAssetPath,
  accentColor = PALETTE.accentBlue,
  title = 'JUDUL UTAMA',
  subtitle = 'Penjelasan singkat visual',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });

  return (
    <PresetCanvas backgroundAssetPath={backgroundAssetPath}>
      <div style={{ padding: 96, color: PALETTE.textPrimary, opacity: enter }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <SceneIcon icon="sparkles" size={40} color={accentColor} />
          <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 78, margin: 0 }}>{title}</h1>
        </div>
        <p style={{ fontFamily: FONT_BODY, fontSize: 34, color: PALETTE.textSecondary }}>{subtitle}</p>
      </div>
    </PresetCanvas>
  );
};

export default MyCustomScene;
```

---

## 4. Pengemasan 1 File ZIP Siap Unduh (`tools/pack_preset_bundle.py`)
Setelah seluruh preset baru di-stage di folder `staging/` dan `storyboard_effects.json` lulus `tools/effects_validator.py`, jalankan:
```bash
python tools/pack_preset_bundle.py --staging ./staging --effects ./storyboard_effects.json --output ./<NamaEpisode>_remotion_bundle.zip
```
Lalu berikan **1 link download `<NamaEpisode>_remotion_bundle.zip`** kepada pengguna untuk dipasang dengan 1 klik lewat `npm run studio` (`[i]`) atau `npm run install:preset -- --from "<path.zip>"`.
