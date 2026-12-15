# Katalog 33 Preset Resmi (`intisari-remotion-studio`)

Seluruh preset di bawah ini dikelompokkan ke dalam **6 Kategori Baku**. Gunakan ID persis (`kebab-case`) saat mengisi `scenePresets[].presetId` di `storyboard_effects.json`.

---

## 1. `hook` (Pembuka & Pemisah Babak)
1. **`hero-hook-title`** *(dikonfigurasi lewat blok root `heroHook`)*
   - Props: `style` (`"cinematic-3tier"` | `"minimal-badge"` | `"none"`), `eyebrow`, `headline`, `subPrefix`, `subHighlight`, `subSuffix`, `accentColor`, `durationInFrames` (**wajib `120–150` frames / 4–5 detik**, jangan lebih dari 150f agar tidak menahan narasi & subtitle).
2. **`chapter-title-card`**
   - Props wajib: `chapterNumber`, `eyebrow`, `title`, `subtitle` (+ opsional `accentColor`).
   - Pakai maksimal 1–2× per video panjang untuk transisi babak besar.
3. **`kinetic-center-title`** *(Preset #22)*
   - Props wajib: `title` (+ opsional `variant`: `"center-editorial-title" | "center-time-stamp" | "center-kinetic-split" | "center-alert-impact"`, `eyebrow`, `subtitle`, `accentColor`).

## 2. `split-screen` (Kartu Split-Screen)
4. **`split-dossier`** *(dikonfigurasi lewat blok root `dossierCards[]`)*
   - Props: `sceneId`, `endSceneId?`, `theme` (`"dark-amber" | "storm-cyan" | "crimson-alert"`), `topBadge`, `title`, `bullets[]` (maksimal **4** item `{ icon, text, triggerKeyword? }`), `bottomPill`, `bottomPillTriggerKeyword?`.
   - **Kontrak Ikon**: Gunakan emoji Unicode langsung (`"📄"`, `"📷"`, `"🛡️"`, `"⚠️"`) **ATAU** salah satu dari **33 token kebab-case resmi** (`file-text`, `image`, `shield`, `shield-check`, `badge-check`, `calendar`, `ruler`, `eye-off`, `briefcase`, `search-check`, `piggy-bank`, `message-square`, `backpack`, `compass`, `wrench`, `graduation-cap`, `clock`, `factory`, `coffee`, `wallet`, `coins`, `alert-triangle`, `trending-up`, `check`, `x`, `zap`, `droplet`, `flame`, `truck`, `home`, `users`, `phone`, `lock`) serta 13 aliasnya (`document`, `doc`, `photo`, `picture`, `warning`, `alert`, `money`, `cash`, `graduate`, `time`, `work`, `chat`, `message`). **DILARANG** mengarang nama ikon bebas di luar daftar ini!
5. **`split-quote`** *(tulis kronologis di `scenePresets[]`)*
   - Props: `sceneId`, `endSceneId?`, `theme?`, `topBadge?`, `quoteText`, `attribution?`, `particles?` (`"snow" | "dust" | "embers" | "none"`), `dayCounter?` (`{ label, subLabel?, progress (0..1), icon? }` atau string singkat).
6. **`split-feed`**
   - Props wajib: `contextIcon`, `contextText`, `sectionTitle`, `topBadge`, `cards[]` (`{ avatarLetter, avatarColor, author, timeAgo, headline, triggerKeyword? }`), `dismissedCard` (`{ ..., triggerKeyword? }`).
7. **`split-comparison`**
   - Props wajib: `left` (`{ tag, metric, headline, accentColor? }`), `right` (`{ tag, metric, headline, accentColor? }`), `centerBadge` (mis. `"VS"`).
8. **`chat-message-thread`** *(Preset #23)*
   - Props wajib: `headerTitle`, `messages[]` (maksimal **4** item `{ sender, text, isSelf?, timeLabel?, triggerKeyword? }`), opsional `headerSubtitle`, `topBadge`, `accentColor`.
9. **`split-checklist`** *(Preset #24)*
   - Props wajib: `title`, `items[]` (maksimal **4** item `{ label, status: "pass" | "fail" | "warn", note?, triggerKeyword? }`), opsional `topBadge`, `verdictLabel`, `verdictTone`.
10. **`split-before-after-wipe`** *(Preset #30)*
   - Props wajib: `before` (`{ tag, metric, headline, accentColor? }`), `after` (`{ tag, metric, headline, accentColor? }`), `deltaBadge`, opsional `wipeDirection` (`"left-to-right" | "right-to-left"`).

## 3. `editorial` (Kliping, Siaran & Kronologi)
8. **`newspaper-highlight`**
   - Props wajib: `publication`, `dateLabel`, `headline`, `leadBefore`, `highlightedClause`, `leadAfter`, `highlightColor?`.
9. **`timeline-tracker`**
   - Props wajib: `title`, `nodes[]` (`{ label, status, detail, triggerKeyword? }`), `accentColor?`. *(Gunakan key `nodes[]`, bukan `milestones[]`.)*
   - Catatan `nodes[].status`: wajib teks pendek status seperti `"DONE"`, `"ACTIVE"`, `"LOCKED"`, atau angka pendek (`"01"`, `"H-1"`), bukan paragraf panjang.
10. **`breaking-news-chyron`**
    - Props wajib: `channelBadge`, `frequencyLabel`, `headline`, `subHeadline`, `tickerText`, `accentColor?`.
11. **`evidence-board-strings`** *(Preset #27)*
    - Props wajib: `title`, `cards[]` (2–4 item `{ icon, label, detail, triggerKeyword? }`, gunakan kontrak ikon resmi SVG/emoji), `conclusionStamp`, opsional `accentColor`.

## 4. `data-viz` (Visualisasi Data & Efek Domino)
11. **`big-stat-counter`**
    - Props wajib: `eyebrow`, `fromValue`, `toValue`, `unit`, `maxValue`, `caption`, `accentColor?`.
12. **`price-surge-card`**
    - Props wajib: `eyebrow`, `itemLabel`, `beforeValue`, `afterValue`, `currencyPrefix`, `surgeBadge`, `caption`, `accentColor?`.
13. **`survival-hud-bars`**
    - Props wajib: `dayBadge`, `title`, `items[]` (`{ icon, label, valueText, fromPercent, toPercent, statusTag, color }`). *(Gunakan key `dayBadge` + `items[]`, bukan `bars[]`.)*
14. **`domino-cascade`** *(Preset #21)*
    - Props wajib: `eyebrow`, `title`, `steps[]` (2–4 item `{ label, metric, detail, triggerKeyword? }`), `bottomCallout?`, `accentColor?`.
15. **`funnel-drop-viz`** *(Preset #25)*
    - Props wajib: `title`, `stages[]` (2–5 tahap `{ label, count, unit?, triggerKeyword? }`), opsional `eyebrow`, `bottomLabel`, `accentColor`.
16. **`payslip-deduction-card`** *(Preset #26)*
    - Props wajib: `title`, `grossAmount` (angka), `deductions[]` (1–4 item `{ label, amount, triggerKeyword? }`), opsional `eyebrow`, `currencyPrefix`, `grossLabel`, `netLabel`, `accentColor`.
17. **`milestone-ladder-climb`** *(Preset #28)*
    - Props wajib: `title`, `steps[]` (2–5 item `{ label, value, fromValue?, triggerKeyword? }`), `caption`, opsional `accentColor`.
18. **`risk-gauge-needle`** *(Preset #29)*
    - Props wajib: `eyebrow`, `fromPercent`, `toPercent`, `zones[]` (`{ label, max, color }`), `statusBadge` (**singkat 1–3 kata**, mis. `"BAHAYA"` / `"DI LUAR MODEL"`), `caption`, opsional `accentColor`.
19. **`elevator-dispatch-router`** *(Preset #31)*
    - Props wajib: `title`, `floors[]` (`{ floor, waiting, status }`), opsional `eyebrow`, `footerCallout`, `accentColor`.
20. **`atmospheric-curtain-opacity`** *(Preset #32)*
    - Props: `eyebrow`, `title`, `upperLabel`, `upperStatus`, `surfaceLabel`, `surfaceStatus`, `opacityPercent`, `accentColor?`.
21. **`dual-sensor-attenuation`** *(Preset #33)*
    - Props: `eyebrow`, `title`, `orbitalLabel`, `orbitalValue`, `orbitalUnit`, `surfaceLabel`, `surfaceValue`, `surfaceUnit`, `accentColor?`.

## 5. `map-callout` (Peta & Sorotan Objek)
15. **`callout-spotlight`**
    - Props wajib: `targetX`, `targetY`, `labelX`, `labelY`, `title`, `subtitle`, `accentColor?`.
16. **`map-pin-flyover`**
    - Props wajib: `title`, `originLabel`, `destLabel`, `distanceLabel`, `accentColor?`.

## 6. `clock-time` (6 Gaya Jam & Timer — Wajib Isi Semua Prop Teks!)
17. **`clock-flip-card`**: wajib `eyebrow` (atau `topLabel`), `fromTime`, `toTime`, `caption` (atau `bottomLabel`).
18. **`clock-analog-sweep`**: wajib `label`, `subtitle`, dan `hoursElapsed` **berupa angka > 0** (misal `5.75` atau `3`, BUKAN string `"05:45"` atau `"3 JAM"`!) *(jangan biarkan default "STASIUN BAWAH TANAH" bocor!)*.
19. **`clock-radial-arc`**: wajib `headerTag` (atau `label`), `footerLabel` (atau `subText`); bila `displayMode: "percent"` wajib `fromPercent`, `toPercent`, `centerSubLabel`.
20. **`clock-subway-led`**: wajib `stationName`, `displayTime`, `alertStatus`.
21. **`clock-rolling-digits`**: wajib `eyebrow`, `startHour`, `startMinute`, `endHour`, `endMinute`, `suffixLabel`.
22. **`clock-cctv-rec`**: wajib `cameraLabel`, `locationLabel`, `timestampText`.
