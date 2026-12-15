import math
import struct
import wave
import os

def generate_cinematic_ambient_bgm():
    os.makedirs("public/audio", exist_ok=True)
    output_path = "public/audio/bgm_ambient.wav"

    sample_rate = 44100
    duration_sec = 28.0
    num_samples = int(sample_rate * duration_sec)

    # Akord ambient dramatis: D minor 9 (D2, A2, D3, F3, A3, C4, E4)
    # Frekuensi dalam Hz
    frequencies = [
        73.42,   # D2 (Deep Sub Bass)
        110.00,  # A2
        146.83,  # D3
        174.61,  # F3 (Minor warmth)
        220.00,  # A3
        261.63,  # C4 (7th tension)
        329.63   # E4 (9th atmosphere)
    ]
    detune = [1.0, 1.002, 0.998, 1.003, 0.997, 1.001, 0.999]

    print("🎵 Menghasilkan musik latar sinematik ambient (WAV 16-bit Stereo)...")

    with wave.open(output_path, "w") as wav_file:
        wav_file.setnchannels(2)      # Stereo
        wav_file.setsampwidth(2)      # 16-bit
        wav_file.setframerate(sample_rate)

        frames = bytearray()

        for i in range(num_samples):
            t = i / sample_rate

            # Volume envelope: Fade in 2 detik, sustain, fade out 3 detik di ujung
            if t < 2.0:
                env = t / 2.0
            elif t > duration_sec - 3.0:
                env = (duration_sec - t) / 3.0
            else:
                env = 1.0

            # LFO lambat untuk efek pad bergerak (slow breath effect)
            lfo = 0.8 + 0.2 * math.sin(2 * math.pi * 0.15 * t)

            left_sample = 0.0
            right_sample = 0.0

            for idx, base_freq in enumerate(frequencies):
                freq = base_freq * detune[idx]
                phase = 2 * math.pi * freq * t
                # Paning stereo sedikit berbeda per frekuensi
                pan_l = 0.5 + 0.3 * math.sin(idx * 1.2)
                pan_r = 1.0 - pan_l

                # Suara gelombang lembut (kombinasi sine + low harmonic)
                wave_val = (math.sin(phase) + 0.3 * math.sin(2 * phase) + 0.1 * math.sin(3 * phase)) / 1.4

                # Berat frekuensi rendah lebih kuat di awal
                amp = (1.0 / (idx + 1)**0.6) * 0.15

                left_sample += wave_val * amp * pan_l
                right_sample += wave_val * amp * pan_r

            total_val_l = max(-1.0, min(1.0, left_sample * env * lfo))
            total_val_r = max(-1.0, min(1.0, right_sample * env * lfo))

            int_l = int(total_val_l * 32767)
            int_r = int(total_val_r * 32767)

            frames.extend(struct.pack("<hh", int_l, int_r))

        wav_file.writeframes(frames)

    print(f"✅ BGM berhasil dibuat di: {output_path} ({os.path.getsize(output_path)} bytes)")

if __name__ == "__main__":
    generate_cinematic_ambient_bgm()

