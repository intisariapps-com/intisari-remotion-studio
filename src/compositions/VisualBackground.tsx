import React from 'react';
import { interpolate, useVideoConfig } from 'remotion';
import { SceneData } from '../types/story';
import { calculateKenBurnsScale } from '../utils/motionPresets';

export interface VisualBackgroundProps {
  currentScene: SceneData;
  frame: number;
}

export const VisualBackground: React.FC<VisualBackgroundProps> = ({
  currentScene,
  frame,
}) => {
  const { fps } = useVideoConfig();

  // Progress frame dalam scene saat ini
  const sceneProgress = Math.max(0, frame - currentScene.startFrame);
  const sceneDuration = Math.max(1, currentScene.durationInFrames);

  // Ken-Burns Effect: Zoom halus 1.0 -> 1.10 baku dari motionPresets
  const kenBurnsScale = calculateKenBurnsScale(sceneProgress, sceneDuration);

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: 1080,
        height: 1920,
        backgroundColor: '#030712',
        overflow: 'hidden',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {/* Container dengan Ken-Burns transform */}
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          transform: `scale(${kenBurnsScale})`,
          transition: 'transform 0.1s linear',
        }}
      >
        {/* SCENE 1: Kemegahan Geografis Indonesia (Sabang s/d Merauke) */}
        {currentScene.sceneId === 'scene_1' && (
          <div style={{ position: 'relative', width: 900, height: 600 }}>
            {/* Samudra Dalam & Radial Glow */}
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: 700,
                height: 700,
                transform: 'translate(-50%, -50%)',
                background: 'radial-gradient(circle, rgba(14, 165, 233, 0.3) 0%, rgba(3, 7, 18, 0) 70%)',
                filter: 'blur(60px)',
              }}
            />

            {/* SVG Visual Kepulauan Nusantara Sinematik */}
            <svg viewBox="0 0 900 450" style={{ width: '100%', height: '100%' }}>
              {/* Garis lintang khatulistiwa */}
              <line x1="50" y1="225" x2="850" y2="225" stroke="rgba(255,255,255,0.12)" strokeDasharray="8 8" />
              
              {/* Garis busur koneksi Sabang ke Merauke */}
              <path
                d="M 120 180 Q 450 80 780 270"
                fill="none"
                stroke="url(#goldGradient)"
                strokeWidth="4"
                strokeDasharray="600"
                strokeDashoffset={interpolate(sceneProgress, [0, 45], [600, 0], { extrapolateRight: 'clamp' })}
              />

              <defs>
                <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>

              {/* Titik Sabang (Ujung Barat) */}
              <circle cx="120" cy="180" r="14" fill="#38bdf8" />
              <circle cx="120" cy="180" r="28" fill="none" stroke="#38bdf8" strokeWidth="2" opacity="0.6">
                <animate attributeName="r" values="14;35;14" dur="2s" repeatCount="indefinite" />
              </circle>
              <text x="120" y="145" fill="#e2e8f0" fontSize="24" fontWeight="800" textAnchor="middle">SABANG</text>

              {/* Titik Merauke (Ujung Timur) */}
              <circle cx="780" cy="270" r="14" fill="#f59e0b" />
              <circle cx="780" cy="270" r="28" fill="none" stroke="#f59e0b" strokeWidth="2" opacity="0.6">
                <animate attributeName="r" values="14;35;14" dur="2s" repeatCount="indefinite" />
              </circle>
              <text x="780" y="325" fill="#e2e8f0" fontSize="24" fontWeight="800" textAnchor="middle">MERAUKE</text>

              {/* Pulau-pulau Representatif (Sumatera, Jawa, Kalimantan, Sulawesi, Papua) */}
              <ellipse cx="220" cy="230" rx="45" ry="18" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              <ellipse cx="360" cy="290" rx="70" ry="14" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              <ellipse cx="440" cy="200" rx="55" ry="40" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              <ellipse cx="560" cy="220" rx="35" ry="38" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              <ellipse cx="720" cy="240" rx="75" ry="50" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
            </svg>
          </div>
        )}

        {/* SCENE 2: Paradoks Hukum & Timbangan Keadilan Miring */}
        {currentScene.sceneId === 'scene_2' && (
          <div style={{ position: 'relative', width: 800, height: 800, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            {/* Timbangan Keadilan yang condong berat sebelah */}
            <svg viewBox="0 0 600 600" style={{ width: '100%', height: '100%' }}>
              {/* Tiang Tengah */}
              <rect x="290" y="150" width="20" height="350" fill="#64748b" rx="6" />
              <circle cx="300" cy="150" r="22" fill="#94a3b8" />
              {/* Alas Pondasi */}
              <polygon points="200,500 400,500 370,470 230,470" fill="#475569" />

              {/* Lengan Timbangan (Berotasi 16 derajat - condong tidak adil) */}
              <g
                transform={`rotate(${interpolate(sceneProgress, [0, 40], [0, 16], { extrapolateRight: 'clamp' })}, 300, 150)`}
              >
                <line x1="80" y1="150" x2="520" y2="150" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" />
                {/* Piringan Kiri (Terangkat Naik - Keadilan Lemah) */}
                <line x1="120" y1="150" x2="80" y2="280" stroke="#94a3b8" strokeWidth="3" />
                <line x1="120" y1="150" x2="160" y2="280" stroke="#94a3b8" strokeWidth="3" />
                <ellipse cx="120" cy="285" rx="55" ry="16" fill="rgba(239, 68, 68, 0.4)" stroke="#ef4444" strokeWidth="3" />

                {/* Piringan Kanan (Menukik Berat ke Bawah - Hukum Tajam ke Bawah) */}
                <line x1="480" y1="150" x2="440" y2="280" stroke="#94a3b8" strokeWidth="3" />
                <line x1="480" y1="150" x2="520" y2="280" stroke="#94a3b8" strokeWidth="3" />
                <ellipse cx="480" cy="285" rx="55" ry="16" fill="rgba(56, 189, 248, 0.4)" stroke="#38bdf8" strokeWidth="3" />
              </g>
            </svg>
          </div>
        )}

        {/* SCENE 3: Gedung Otoritas Menjulang di Bawah Langit Kelam */}
        {currentScene.sceneId === 'scene_3' && (
          <div style={{ position: 'relative', width: 900, height: 900, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <svg viewBox="0 0 600 600" style={{ width: '100%', height: '100%' }}>
              {/* Gedung Pengadilan Megah */}
              <polygon points="120,280 300,160 480,280" fill="#334155" stroke="#475569" strokeWidth="4" />
              {/* Pilar-Pilar Besar */}
              <rect x="150" y="280" width="40" height="220" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              <rect x="230" y="280" width="40" height="220" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              <rect x="330" y="280" width="40" height="220" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              <rect x="410" y="280" width="40" height="220" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              {/* Tangga Dasar */}
              <rect x="100" y="500" width="400" height="30" fill="#0f172a" />
              <rect x="80" y="530" width="440" height="30" fill="#0f172a" />
              {/* Aura Merah Retak Keadilan */}
              <circle cx="300" cy="350" r="180" fill="radial-gradient(circle, rgba(244,63,94,0.2) 0%, rgba(0,0,0,0) 70%)" />
            </svg>
          </div>
        )}

        {/* SCENE 4: Tantangan Pemuda - Fajar Baru & Siluet Generasi Penerus */}
        {currentScene.sceneId === 'scene_4' && (
          <div style={{ position: 'relative', width: 900, height: 900, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            {/* Cahaya Fajar Terbit di Bawah */}
            <div
              style={{
                position: 'absolute',
                bottom: 200,
                width: 750,
                height: 400,
                background: 'radial-gradient(ellipse at bottom, rgba(234, 179, 8, 0.45) 0%, rgba(249, 115, 22, 0.2) 50%, rgba(3, 7, 18, 0) 80%)',
                filter: 'blur(50px)',
              }}
            />

            <svg viewBox="0 0 600 600" style={{ width: '100%', height: '100%' }}>
              {/* Garis Cakrawala Fajar */}
              <line x1="50" y1="460" x2="550" y2="460" stroke="#facc15" strokeWidth="3" opacity="0.8" />
              
              {/* Siluet 3 Pemuda Berdiri Menatap Masa Depan */}
              {/* Pemuda Tengah (Mengangkat Tangan Menunjuk Arah) */}
              <circle cx="300" cy="340" r="22" fill="#f8fafc" />
              <path d="M 285 365 L 315 365 L 325 460 L 275 460 Z" fill="#f8fafc" />
              <line x1="315" y1="380" x2="350" y2="330" stroke="#f8fafc" strokeWidth="8" strokeLinecap="round" />

              {/* Pemuda Kiri */}
              <circle cx="230" cy="360" r="18" fill="#cbd5e1" />
              <path d="M 218 380 L 242 380 L 250 460 L 210 460 Z" fill="#cbd5e1" />

              {/* Pemuda Kanan */}
              <circle cx="370" cy="360" r="18" fill="#cbd5e1" />
              <path d="M 358 380 L 382 380 L 390 460 L 350 460 Z" fill="#cbd5e1" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
};

