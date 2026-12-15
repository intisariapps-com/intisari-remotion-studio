import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import {
  computePayslipTotals,
  formatCurrencyNominal,
  type PayslipDeductionInput,
} from '../../utils/wave2PresetMath';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['600', '700', '800'], subsets: ['latin'] });

export interface PayslipDeductionCardSceneProps {
  backgroundAssetPath?: string;
  eyebrow?: string;
  title: string;
  currencyPrefix?: string;
  grossLabel?: string;
  grossAmount: number;
  deductions: PayslipDeductionInput[];
  netLabel?: string;
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

/**
 * Preset Galeri #26 (`payslip-deduction-card`): Rincian struk/slip gaji kotor,
 * potongan berurutan berwarna merah, dan kalkulasi nominal bersih akhir.
 */
export const PayslipDeductionCardScene: React.FC<PayslipDeductionCardSceneProps> = ({
  backgroundAssetPath,
  eyebrow = 'RINCIAN SLIP BULAN INI',
  title,
  currencyPrefix = 'Rp',
  grossLabel = 'Gaji Kotor di Kertas',
  grossAmount,
  deductions,
  netLabel = 'Sisa Diterima Bersih',
  accentColor = '#f59e0b',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeDeductions = (deductions ?? []).slice(0, 4);
  const totals = computePayslipTotals(grossAmount, safeDeductions);
  const safeDur = Math.max(60, durationInFrames);

  const cardEnter = spring({ frame, fps, config: { damping: 14, stiffness: 115, mass: 0.85 } });
  const netTrigger = Math.round(safeDur * 0.54);
  const netPop = spring({ frame: Math.max(0, frame - netTrigger), fps, config: { damping: 16, stiffness: 150, mass: 0.72 } });
  const animatedNet = interpolate(netPop, [0, 1], [totals.grossAmount, totals.netAmount]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#040711', overflow: 'hidden' }}>
      {backgroundAssetPath ? (
        <Img
          src={staticFile(backgroundAssetPath)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(14px) brightness(0.22)', transform: 'scale(1.06)' }}
        />
      ) : null}

      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 64 }}>
        <div
          style={{
            width: '100%',
            maxWidth: 880,
            backgroundColor: 'rgba(11, 17, 32, 0.96)',
            border: `2px solid ${accentColor}66`,
            borderRadius: 22,
            padding: '38px 46px',
            boxShadow: '0 32px 80px rgba(0, 0, 0, 0.8)',
            opacity: cardEnter,
            transform: `translateY(${interpolate(cardEnter, [0, 1], [36, 0])}px)`,
          }}
        >
          {/* Header Slip */}
          <div style={{ borderBottom: '2px dashed rgba(255,255,255,0.16)', paddingBottom: 20, marginBottom: 24 }}>
            <div style={{ fontFamily: interFont, fontSize: 16, fontWeight: 800, color: accentColor, letterSpacing: '0.2em' }}>
              {eyebrow}
            </div>
            <div style={{ fontFamily: oswaldFont, fontSize: 48, fontWeight: 700, color: '#ffffff', marginTop: 4, textTransform: 'uppercase' }}>
              {title}
            </div>
          </div>

          {/* Gaji Kotor */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 18 }}>
            <span style={{ fontFamily: interFont, fontSize: 23, fontWeight: 700, color: '#cbd5e1' }}>
              {grossLabel}
            </span>
            <span style={{ fontFamily: oswaldFont, fontSize: 38, fontWeight: 700, color: '#f8fafc', fontVariantNumeric: 'tabular-nums' }}>
              {formatCurrencyNominal(totals.grossAmount, currencyPrefix)}
            </span>
          </div>

          {/* Item Potongan Beruntun */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            {safeDeductions.map((item, idx) => {
              const cue = typeof item.revealFrame === 'number' ? item.revealFrame : 12 + idx * 14;
              const enter = spring({ frame: Math.max(0, frame - cue), fps, config: { damping: 14, stiffness: 130, mass: 0.75 } });
              return (
                <div
                  key={`${item.label}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 18px',
                    borderRadius: 10,
                    backgroundColor: 'rgba(244, 63, 94, 0.1)',
                    borderLeft: '4px solid #f43f5e',
                    opacity: enter,
                    transform: `translateX(${interpolate(enter, [0, 1], [-24, 0])}px)`,
                  }}
                >
                  <span style={{ fontFamily: interFont, fontSize: 21, fontWeight: 600, color: '#fecdd3' }}>
                    {item.label}
                  </span>
                  <span style={{ fontFamily: oswaldFont, fontSize: 28, fontWeight: 700, color: '#fb7185', fontVariantNumeric: 'tabular-nums' }}>
                    -{formatCurrencyNominal(Math.abs(item.amount), currencyPrefix)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Total Bersih Akhir */}
          <div
            style={{
              borderTop: `2px solid ${accentColor}`,
              paddingTop: 22,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontFamily: interFont, fontSize: 22, fontWeight: 800, color: '#f8fafc' }}>
                {netLabel}
              </div>
              <div style={{ fontFamily: interFont, fontSize: 15, fontWeight: 600, color: '#94a3b8', marginTop: 4 }}>
                Tersisa {totals.remainingPercent}% dari nominal awal
              </div>
            </div>
            <div style={{ fontFamily: oswaldFont, fontSize: 52, fontWeight: 700, color: accentColor, fontVariantNumeric: 'tabular-nums' }}>
              {formatCurrencyNominal(animatedNet, currencyPrefix)}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
