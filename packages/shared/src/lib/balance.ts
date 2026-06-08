import type { Aporte, Gasto } from '../types';

export interface ComputedBalance {
  total_collected: number;
  total_spent: number;
  available: number;
  progress_pct: number | null;
  surplus: number;
  deficit: number;
}

/**
 * Computes a chancha's balance from its confirmed contributions and expenses.
 * Always derived, never stored.
 */
export function computeBalance(
  aportes: Aporte[],
  gastos: Gasto[],
  goalAmount?: number | null,
): ComputedBalance {
  const totalCollected = aportes
    .filter((a) => a.status === 'confirmed')
    .reduce((sum, a) => sum + Number(a.amount), 0);

  const totalSpent = gastos.reduce((sum, g) => sum + Number(g.amount), 0);

  const available = totalCollected - totalSpent;

  const progressPct =
    goalAmount && goalAmount > 0
      ? Math.min((totalCollected / goalAmount) * 100, 100)
      : null;

  return {
    total_collected: round2(totalCollected),
    total_spent: round2(totalSpent),
    available: round2(available),
    progress_pct: progressPct === null ? null : round2(progressPct),
    surplus: available > 0 ? round2(available) : 0,
    deficit: available < 0 ? round2(Math.abs(available)) : 0,
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
