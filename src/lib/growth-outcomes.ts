export interface GrowthSummaryInput {
  totalSavedPaise: number;
  completedPooledOrders: number;
  totalOrders: number;
  guardBlocksHeeded: number;
  onTimeApprovals: number;
}

export function computeGrowthOutcomes(input: GrowthSummaryInput) {
  const poolRateBps =
    input.totalOrders > 0 ? Math.round((input.completedPooledOrders / input.totalOrders) * 10000) : 0;

  // Transparent deterministic trust score (0-100), not a bank credit score claim
  const rawScore =
    40 +
    Math.min(25, input.completedPooledOrders * 5) +
    Math.min(20, input.guardBlocksHeeded * 5) +
    Math.min(15, input.onTimeApprovals * 3);

  return {
    totalSavedPaise: input.totalSavedPaise,
    poolRateBps,
    trustScore: Math.min(100, rawScore),
    creditReadinessNote:
      'Internal VyapaarSetu trade-discipline indicator only (not an official bureau or bank credit score).',
  };
}
