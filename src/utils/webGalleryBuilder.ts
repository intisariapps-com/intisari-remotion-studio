/**
 * Generator HTML Interactive Preset Gallery (terinspirasi `Lemo-Opuscar`).
 * Membangkitkan halaman web etalase 37 preset sinematik secara deterministik
 * langsung dari `PRESET_REGISTRY` & `PRESET_CATEGORIES` tanpa dependensi eksternal.
 */
import type { PresetCategoryMeta, PresetRegistryEntry } from '../presets/registry';

export interface BuildWebGalleryOptions {
  presets: readonly PresetRegistryEntry[];
  categories: readonly PresetCategoryMeta[];
  mediaBasePath?: string;
  repoUrl?: string;
}

const escapeHtml = (input: string): string =>
  String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildSampleJsonSnippet = (preset: PresetRegistryEntry): string => {
  if (preset.id === 'hero-hook-title') {
    return JSON.stringify(
      {
        heroHook: {
          style: 'cinematic-3tier',
          eyebrow: 'DOKUMENTER INTERAKTIF',
          headline: 'JUDUL UTAMA EPISODE',
          subPrefix: 'SELAMA ',
          subHighlight: '30 HARI',
          subSuffix: '',
          accentColor: '#38bdf8',
          durationInFrames: preset.durationInFrames,
        },
      },
      null,
      2
    );
  }
  return JSON.stringify(
    {
      sceneId: 'ADEGAN_01',
      presetId: preset.id,
      displayMode: 'fullscreen',
      props: {
        title: preset.name,
        accentColor: '#38bdf8',
      },
    },
    null,
    2
  );
};

export const buildWebGalleryHtml = (options: BuildWebGalleryOptions): string => {
  const {
    presets,
    categories,
    mediaBasePath = './presets-gallery',
    repoUrl = 'https://github.com/intisariapps-com/intisari-remotion-studio',
  } = options;

  const base = mediaBasePath.replace(/\/+$/, '');
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const filterButtons = [
    `<button class="pill active" data-category="all">Semua (${presets.length})</button>`,
    ...categories.map((cat) => {
      const count = presets.filter((p) => p.category === cat.id).length;
      return `<button class="pill" data-category="${escapeHtml(cat.id)}">${escapeHtml(cat.title)} (${count})</button>`;
    }),
  ].join('\n        ');

  const cardsHtml = presets
    .map((preset, idx) => {
      const cat = catMap.get(preset.category);
      const posterSrc = `${base}/${preset.category}/${preset.id}.png`;
      const videoSrc = `${base}/${preset.category}/${preset.id}.mp4`;
      const durSec = (preset.durationInFrames / 30).toFixed(1);
      const sampleJson = buildSampleJsonSnippet(preset);
      const searchBlob = `${preset.id} ${preset.name} ${preset.description} ${preset.bestFor} ${preset.category}`.toLowerCase();

      return `
      <article class="card" data-category="${escapeHtml(preset.category)}" data-search="${escapeHtml(searchBlob)}">
        <div class="media-wrap">
          <video class="preview-video" poster="${escapeHtml(posterSrc)}" preload="none" muted loop playsinline>
            <source src="${escapeHtml(videoSrc)}" type="video/mp4" />
          </video>
          <span class="badge-num">#${String(idx + 1).padStart(2, '0')}</span>
          <span class="badge-dur">${durSec}s</span>
          <span class="play-hint">Hover / Klik untuk Putar</span>
        </div>
        <div class="card-body">
          <div class="meta-row">
            <span class="cat-tag">${escapeHtml(cat?.title ?? preset.category)}</span>
            <code class="preset-id">${escapeHtml(preset.id)}</code>
          </div>
          <h3>${escapeHtml(preset.name)}</h3>
          <p class="desc">${escapeHtml(preset.description)}</p>
          <p class="best-for"><strong>Cocok untuk:</strong> ${escapeHtml(preset.bestFor)}</p>
          <div class="actions">
            <button class="btn-copy" data-json="${escapeHtml(sampleJson)}">Salin JSON</button>
            <a class="btn-mp4" href="${escapeHtml(videoSrc)}" target="_blank" rel="noopener">Buka MP4</a>
          </div>
        </div>
      </article>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Galeri ${presets.length} Preset Sinematik — Intisari Remotion Studio</title>
  <style>
    :root {
      --bg: #070b14;
      --surface: #0f172a;
      --border: rgba(148, 163, 184, 0.18);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-soft: rgba(56, 189, 248, 0.14);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      background: radial-gradient(circle at top, #0f1c38 0%, var(--bg) 52%);
      color: var(--text);
      line-height: 1.5;
    }
    header {
      max-width: 1280px;
      margin: 0 auto;
      padding: 44px 24px 24px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-end;
      gap: 20px;
    }
    .eyebrow {
      display: inline-block;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent);
      background: var(--accent-soft);
      border: 1px solid rgba(56, 189, 248, 0.35);
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: 12px;
    }
    h1 { margin: 0 0 8px; font-size: clamp(26px, 4vw, 40px); letter-spacing: -0.02em; }
    .subtitle { margin: 0; color: var(--muted); max-width: 680px; font-size: 15px; }
    .header-cta { display: flex; gap: 10px; flex-wrap: wrap; }
    .cta-btn {
      text-decoration: none;
      color: #04101c;
      background: var(--accent);
      font-weight: 700;
      padding: 10px 18px;
      border-radius: 10px;
      font-size: 14px;
    }
    .cta-ghost {
      text-decoration: none;
      color: var(--text);
      border: 1px solid var(--border);
      background: rgba(15, 23, 42, 0.7);
      padding: 10px 16px;
      border-radius: 10px;
      font-size: 14px;
    }
    .controls {
      max-width: 1280px;
      margin: 0 auto 24px;
      padding: 0 24px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .search-box {
      width: 100%;
      max-width: 440px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 11px 16px;
      border-radius: 10px;
      font-size: 14px;
    }
    .pills { display: flex; flex-wrap: wrap; gap: 8px; }
    .pill {
      cursor: pointer;
      border: 1px solid var(--border);
      background: rgba(15, 23, 42, 0.75);
      color: var(--muted);
      padding: 7px 14px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      transition: all 0.16s ease;
    }
    .pill:hover, .pill.active {
      color: #04101c;
      background: var(--accent);
      border-color: var(--accent);
    }
    main {
      max-width: 1280px;
      margin: 0 auto 64px;
      padding: 0 24px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
      gap: 20px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform 0.18s ease, border-color 0.18s ease;
    }
    .card:hover { transform: translateY(-3px); border-color: rgba(56, 189, 248, 0.45); }
    .card.hidden { display: none; }
    .media-wrap {
      position: relative;
      aspect-ratio: 16 / 9;
      background: #020617;
      cursor: pointer;
      overflow: hidden;
    }
    .preview-video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .badge-num, .badge-dur, .play-hint {
      position: absolute;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      background: rgba(2, 6, 23, 0.78);
      backdrop-filter: blur(6px);
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .badge-num { top: 10px; left: 10px; color: var(--accent); }
    .badge-dur { top: 10px; right: 10px; color: var(--text); }
    .play-hint { bottom: 10px; right: 10px; color: var(--muted); transition: opacity 0.15s; }
    .media-wrap.playing .play-hint { opacity: 0; }
    .card-body { padding: 16px; display: flex; flex-direction: column; flex: 1; gap: 8px; }
    .meta-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .cat-tag { font-size: 11px; color: var(--accent); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
    .preset-id { font-size: 12px; background: rgba(148, 163, 184, 0.12); padding: 2px 7px; border-radius: 5px; color: #e2e8f0; }
    h3 { margin: 2px 0 0; font-size: 16px; }
    .desc { margin: 0; font-size: 13px; color: var(--muted); }
    .best-for { margin: 0; font-size: 12px; color: #cbd5e1; }
    .actions { margin-top: auto; padding-top: 10px; display: flex; gap: 8px; }
    .btn-copy, .btn-mp4 {
      flex: 1;
      text-align: center;
      font-size: 13px;
      font-weight: 600;
      padding: 8px 12px;
      border-radius: 8px;
      cursor: pointer;
      text-decoration: none;
    }
    .btn-copy {
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid rgba(56, 189, 248, 0.4);
    }
    .btn-copy:hover { background: var(--accent); color: #04101c; }
    .btn-mp4 {
      background: transparent;
      color: var(--muted);
      border: 1px solid var(--border);
    }
    .btn-mp4:hover { color: var(--text); border-color: var(--muted); }
    #toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #0ea5e9;
      color: #04101c;
      font-weight: 700;
      padding: 10px 18px;
      border-radius: 10px;
      opacity: 0;
      pointer-events: none;
      transform: translateY(10px);
      transition: all 0.2s ease;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    }
    #toast.show { opacity: 1; transform: translateY(0); }
    footer {
      text-align: center;
      padding: 24px;
      color: var(--muted);
      font-size: 13px;
      border-top: 1px solid var(--border);
    }
    footer a { color: var(--accent); text-decoration: none; }
  </style>
</head>
<body>
  <header>
    <div>
      <span class="eyebrow">Intisari Remotion Studio · MIT Open Source</span>
      <h1>Galeri ${presets.length} Preset Animasi Sinematik</h1>
      <p class="subtitle">Arahkan kursor atau klik kartu untuk memutar preview MP4. Klik <strong>Salin JSON</strong> untuk langsung memasang preset ke <code>storyboard_effects.json</code>.</p>
    </div>
    <div class="header-cta">
      <a class="cta-btn" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener">Buka GitHub Repo</a>
      <a class="cta-ghost" href="${escapeHtml(repoUrl)}/releases" target="_blank" rel="noopener">Unduh Plugin AI</a>
    </div>
  </header>

  <section class="controls">
    <input id="searchInput" class="search-box" type="search" placeholder="Cari preset (mis. clock, split, quote, chart, radar)..." />
    <div class="pills" id="categoryPills">
        ${filterButtons}
    </div>
  </section>

  <main id="galleryGrid">
${cardsHtml}
  </main>

  <div id="toast">Snippet JSON disalin ke clipboard!</div>

  <footer>
    Dibuat secara deterministik dari <code>PRESET_REGISTRY</code> · <a href="${escapeHtml(repoUrl)}">intisariapps-com/intisari-remotion-studio</a>
  </footer>

  <script>
    (function () {
      var activeCategory = 'all';
      var searchInput = document.getElementById('searchInput');
      var pills = document.querySelectorAll('.pill');
      var cards = document.querySelectorAll('.card');
      var toast = document.getElementById('toast');
      var toastTimer = null;

      function applyFilters() {
        var q = (searchInput.value || '').trim().toLowerCase();
        cards.forEach(function (card) {
          var matchCat = activeCategory === 'all' || card.dataset.category === activeCategory;
          var matchSearch = !q || (card.dataset.search || '').indexOf(q) !== -1;
          card.classList.toggle('hidden', !(matchCat && matchSearch));
        });
      }

      pills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          pills.forEach(function (p) { p.classList.remove('active'); });
          pill.classList.add('active');
          activeCategory = pill.dataset.category || 'all';
          applyFilters();
        });
      });

      searchInput.addEventListener('input', applyFilters);

      document.querySelectorAll('.media-wrap').forEach(function (wrap) {
        var vid = wrap.querySelector('video');
        if (!vid) return;
        wrap.addEventListener('mouseenter', function () {
          wrap.classList.add('playing');
          vid.play().catch(function () {});
        });
        wrap.addEventListener('mouseleave', function () {
          vid.pause();
          wrap.classList.remove('playing');
        });
        wrap.addEventListener('click', function () {
          if (vid.paused) {
            wrap.classList.add('playing');
            vid.play().catch(function () {});
          } else {
            vid.pause();
            wrap.classList.remove('playing');
          }
        });
      });

      document.querySelectorAll('.btn-copy').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var json = btn.dataset.json || '';
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(json).catch(function () {});
          }
          toast.classList.add('show');
          clearTimeout(toastTimer);
          toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2000);
        });
      });
    })();
  </script>
</body>
</html>
`;
};
