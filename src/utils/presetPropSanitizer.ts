/**
 * Menormalkan nilai `hoursElapsed` untuk ClockAnalogSweep agar input string
 * seperti "3 JAM" atau "05:45" tidak pernah menghasilkan NaN saat dikalikan sudut jarum jam.
 */
export const parseHoursElapsed = (raw: unknown, fallback = 6): number => {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const hhmm = trimmed.match(/^(\d{1,2})[:.](\d{2})$/);
    if (hhmm) {
      const h = Number.parseInt(hhmm[1], 10);
      const m = Number.parseInt(hhmm[2], 10);
      const val = Number((h + m / 60).toFixed(3));
      return Number.isFinite(val) && val > 0 ? val : fallback;
    }
    const numMatch = trimmed.match(/(\d+(?:[.,]\d+)?)/);
    if (numMatch) {
      const parsed = Number.parseFloat(numMatch[1].replace(',', '.'));
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }
  }
  return fallback;
};

export interface NormalizedSurvivalBarItem {
  icon: string;
  label: string;
  valueText: string;
  fromPercent: number;
  toPercent: number;
  statusTag: string;
  color: string;
}

/**
 * Menormalkan props `survival-hud-bars` agar menerima baik `items[]` maupun alias `bars[]`
 * serta baik `{ fromPercent, toPercent }` maupun `{ percent }` tanpa pernah kosong atau NaN.
 */
export const normalizeSurvivalHudItems = (
  props: Record<string, any> | null | undefined,
): NormalizedSurvivalBarItem[] => {
  const rawList = Array.isArray(props?.items)
    ? props.items
    : Array.isArray(props?.bars)
      ? props.bars
      : [];

  return rawList.map((raw: any) => {
    const rawTo = Number(raw?.toPercent ?? raw?.percent);
    const toPercent = Number.isFinite(rawTo) ? Math.max(0, Math.min(100, rawTo)) : 50;
    const rawFrom = Number(raw?.fromPercent);
    const fromPercent = Number.isFinite(rawFrom) ? Math.max(0, Math.min(100, rawFrom)) : 100;
    const defaultStatus = toPercent <= 30 ? 'KRITIS' : toPercent <= 60 ? 'WASPADA' : 'STABIL';
    return {
      icon: String(raw?.icon ?? '⚡'),
      label: String(raw?.label ?? raw?.title ?? 'INDIKATOR'),
      valueText: String(raw?.valueText ?? `${Math.round(toPercent)}%`),
      fromPercent,
      toPercent,
      statusTag: String(raw?.statusTag ?? raw?.status ?? defaultStatus),
      color: String(raw?.color ?? '#38bdf8'),
    };
  });
};

export interface NormalizedTimelineNode {
  label: string;
  status: string;
  detail: string;
  triggerKeyword?: string;
  revealFrame?: number;
}

/**
 * Menormalkan props `timeline-tracker` agar menerima baik `nodes[]` maupun alias `milestones[]`
 * serta `{ status }` atau `{ title }` dan `{ detail }` atau `{ description }`.
 */
export const normalizeTimelineNodes = (
  props: Record<string, any> | null | undefined,
): NormalizedTimelineNode[] => {
  const rawList = Array.isArray(props?.nodes)
    ? props.nodes
    : Array.isArray(props?.milestones)
      ? props.milestones
      : [];

  return rawList.map((raw: any) => ({
    label: String(raw?.label ?? raw?.timeLabel ?? ''),
    status: String(raw?.status ?? raw?.title ?? ''),
    detail: String(raw?.detail ?? raw?.description ?? ''),
    triggerKeyword: typeof raw?.triggerKeyword === 'string' ? raw.triggerKeyword : undefined,
    revealFrame: typeof raw?.revealFrame === 'number' ? raw.revealFrame : undefined,
  }));
};
