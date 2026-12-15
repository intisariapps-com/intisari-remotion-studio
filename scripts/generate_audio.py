import asyncio
import json
import os
import re
import edge_tts

VOICE = "id-ID-ArdiNeural"
NARRATION_TEXT = (
    "Indonesia itu luas dari Sabang sampai Merauke. "
    "Tapi dengan luasnya negara Indonesia, ternyata tidak begitu luas hukum yang ada di negaranya. "
    "Hukumnya hanya bergerak dari atas ke bawah, seperti tetesan air hujan yang membasahi bumi. "
    "Tapi di balik hukumnya yang tidak adil, banyak sekali keadilan yang tidak ditegakkan, "
    "entah sampai kapan hal ini akan terus berlanjut. "
    "Apakah pemuda bisa merubahnya?"
)

# Pemetaan Scene berdasarkan babak narasi
SCENE_DEFINITIONS = [
    {
        "sceneId": "scene_1",
        "title": "Kemegahan Geografis",
        "subtitle": "Sabang sampai Merauke",
        "themeColor": "#0ea5e9",
        "bgType": "map_gold",
        "keywords": ["Sabang", "Merauke", "luas"]
    },
    {
        "sceneId": "scene_2",
        "title": "Paradoks Hukum",
        "subtitle": "Tetesan Air Hujan",
        "themeColor": "#6366f1",
        "bgType": "rain_justice",
        "keywords": ["hukum", "bergerak", "hujan"]
    },
    {
        "sceneId": "scene_3",
        "title": "Ketimpangan Keadilan",
        "subtitle": "Keadilan yang Tidak Ditegakkan",
        "themeColor": "#f43f5e",
        "bgType": "dark_city",
        "keywords": ["adil", "keadilan", "berlanjut"]
    },
    {
        "sceneId": "scene_4",
        "title": "Tantangan Masa Depan",
        "subtitle": "Apakah Pemuda Bisa Merubahnya?",
        "themeColor": "#eab308",
        "bgType": "youth_light",
        "keywords": ["pemuda", "merubahnya"]
    }
]

async def synthesize_narration():
    os.makedirs("public/audio", exist_ok=True)
    os.makedirs("public/data", exist_ok=True)
    output_audio_path = "public/audio/voiceover.mp3"
    output_manifest_path = "public/data/narration_manifest.json"

    print(f"🎙️  Menyintesis suara narator via edge-tts ({VOICE})...")
    communicate = edge_tts.Communicate(NARRATION_TEXT, voice=VOICE, rate="+0%", pitch="+0Hz")

    audio_data = bytearray()
    sentences = []

    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_data.extend(chunk["data"])
        elif chunk["type"] == "SentenceBoundary":
            # offset dan duration dalam satuan 100ns (1 detik = 10,000,000 unit)
            offset_sec = chunk["offset"] / 10_000_000.0
            duration_sec = chunk["duration"] / 10_000_000.0
            text = chunk["text"]
            sentences.append({
                "text": text,
                "start": round(offset_sec, 3),
                "end": round(offset_sec + duration_sec, 3),
                "duration": round(duration_sec, 3)
            })

    with open(output_audio_path, "wb") as f:
        f.write(audio_data)

    print(f"✅ Berkas audio tersimpan: {output_audio_path} ({len(audio_data)} bytes)")

    # Breakdown kata-per-kata secara presisi berbasis batas kalimat
    FPS = 30
    all_words = []

    for sentence in sentences:
        raw_words = re.findall(r"\w+[^\s]*", sentence["text"])
        if not raw_words:
            continue

        sent_start = sentence["start"]
        sent_duration = sentence["duration"]
        total_chars = sum(len(w) for w in raw_words)

        current_time = sent_start
        for w in raw_words:
            clean_word = re.sub(r"[^\w]", "", w)
            # Proporsi durasi kata berdasarkan panjang karakter
            word_fraction = len(w) / total_chars if total_chars > 0 else (1 / len(raw_words))
            word_dur = round(sent_duration * word_fraction, 3)
            w_start = round(current_time, 3)
            w_end = round(current_time + word_dur, 3)

            all_words.append({
                "word": clean_word,
                "raw": w,
                "start": w_start,
                "end": w_end,
                "startFrame": int(w_start * FPS),
                "endFrame": int(w_end * FPS)
            })
            current_time += word_dur

    total_duration = sentences[-1]["end"] if sentences else 0
    # Beri padding jeda 1 detik di akhir video
    total_duration_with_padding = round(total_duration + 1.2, 2)
    total_frames = int(total_duration_with_padding * FPS)

    # Petakan kata ke 4 scenes
    num_words = len(all_words)
    chunk_size = num_words // 4
    scenes = []

    for idx, sc_def in enumerate(SCENE_DEFINITIONS):
        start_idx = idx * chunk_size
        end_idx = (idx + 1) * chunk_size if idx < 3 else num_words
        scene_words = all_words[start_idx:end_idx]

        sc_start = scene_words[0]["start"] if scene_words else 0
        sc_end = scene_words[-1]["end"] if scene_words else total_duration
        if idx == 3:
            sc_end = total_duration_with_padding

        scenes.append({
            "sceneId": sc_def["sceneId"],
            "title": sc_def["title"],
            "subtitle": sc_def["subtitle"],
            "themeColor": sc_def["themeColor"],
            "bgType": sc_def["bgType"],
            "start": sc_start,
            "end": sc_end,
            "startFrame": int(sc_start * FPS),
            "endFrame": int(sc_end * FPS),
            "durationInFrames": int(sc_end * FPS) - int(sc_start * FPS),
            "words": scene_words
        })

    manifest = {
        "title": "Paradoks Keadilan Indonesia",
        "ratio": "9:16",
        "resolution": {
            "width": 1080,
            "height": 1920
        },
        "fps": FPS,
        "totalDuration": total_duration_with_padding,
        "totalFrames": total_frames,
        "voiceoverFile": "audio/voiceover.mp3",
        "bgmFile": "audio/bgm_ambient.mp3",
        "scenes": scenes,
        "words": all_words
    }

    with open(output_manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)

    print(f"✅ Berkas manifesto tersimpan: {output_manifest_path}")
    print(f"📊 Total Durasi : {total_duration_with_padding} detik ({total_frames} frames @ {FPS} FPS)")
    print(f"📑 Total Kata   : {len(all_words)} kata dalam {len(scenes)} adegan")

if __name__ == "__main__":
    asyncio.run(synthesize_narration())

