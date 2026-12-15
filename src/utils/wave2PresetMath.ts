export interface FunnelStageInput {
  label: string;
  count: number;
  unit?: string;
  triggerKeyword?: string;
  revealFrame?: number;
}

export interface FunnelStageMetric extends FunnelStageInput {
  widthPercent: number;
}

export interface FunnelSummary {
  topCount: number;
  finalCount: number;
  conversionPercent: number;
  stages: FunnelStageMetric[];
}

export interface PayslipDeductionInput {
  label: string;
  amount: number;
  triggerKeyword?: string;
  revealFrame?: number;
}

export interface PayslipSummary {
  grossAmount: number;
  totalDeductions: number;
  netAmount: number;
  remainingPercent: number;
}

/**
 * Menghitung rasio kelolosan dan lebar bar proporsional tiap tahap corong seleksi.
 */
export const computeFunnelMetrics = (stages: FunnelStageInput[]): FunnelSummary => {
  if (!Array.isArray(stages) || stages.length === 0) {
    return { topCount: 0, finalCount: 0, conversionPercent: 0, stages: [] };
  }
  const topCount = Math.max(0, Number(stages[0]?.count) || 0);
  const finalCount = Math.max(0, Number(stages[stages.length - 1]?.count) || 0);
  const rawConv = topCount > 0 ? (finalCount / topCount) * 100 : 0;
  const conversionPercent = Number(rawConv.toFixed(rawConv < 10 ? 1 : 0));

  const computed: FunnelStageMetric[] = stages.map((st) => {
    const safeCount = Math.max(0, Number(st.count) || 0);
    const pct = topCount > 0 ? Math.min(100, (safeCount / topCount) * 100) : 0;
    return {
      ...st,
      count: safeCount,
      widthPercent: Number(pct.toFixed(2)),
    };
  });

  return { topCount, finalCount, conversionPercent, stages: computed };
};

/**
 * Menghitung akumulasi potongan serta nominal bersih akhir pada slip gaji/tagihan.
 */
export const computePayslipTotals = (
  grossAmount: number,
  deductions: PayslipDeductionInput[]
): PayslipSummary => {
  const safeGross = Math.max(0, Number(grossAmount) || 0);
  const totalDeductions = (deductions ?? []).reduce(
    (sum, item) => sum + Math.max(0, Number(item.amount) || 0),
    0
  );
  const netAmount = safeGross - totalDeductions;
  const remainingPercent =
    safeGross > 0 ? Math.round((Math.max(0, netAmount) / safeGross) * 100) : 0;

  return {
    grossAmount: safeGross,
    totalDeductions,
    netAmount,
    remainingPercent,
  };
};

export const formatCurrencyNominal = (value: number, prefix = 'Rp'): string => {
  const absFormatted = Math.round(Math.abs(value)).toLocaleString('id-ID');
  return value < 0 ? `-${prefix}${absFormatted}` : `${prefix}${absFormatted}`;
};
