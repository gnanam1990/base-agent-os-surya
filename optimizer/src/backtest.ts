import type { Allocation } from '@surya/core';

export interface BacktestResult {
  starting_capital: number;
  ending_capital: number;
  apr_realized_bps: number;
  max_drawdown_bps: number;
  worst_day_bps: number;
  days_above_target: number;
}

interface HistoricalAPY {
  timestamp: number;
  apy: number;
}

async function fetchHistoricalAPY(poolAddress: string, days: number): Promise<HistoricalAPY[]> {
  try {
    const resp = await fetch(`https://yields.llama.fi/chart/${poolAddress}`);
    if (!resp.ok) return [];
    const data = await resp.json() as { data?: Array<{ timestamp: number; apy: number }> };
    const series = data?.data ?? [];
    const cutoff = Date.now() / 1000 - days * 86400;
    return series
      .filter((d) => d.timestamp >= cutoff)
      .map((d) => ({ timestamp: d.timestamp, apy: d.apy }));
  } catch {
    return [];
  }
}

export async function backtest(allocations: Allocation[], days: number = 90): Promise<BacktestResult> {
  const startingCapital = allocations.reduce((s, a) => s + a.amount_usd, 0);

  // Fetch historical APYs for all pools
  const historicalData = await Promise.all(
    allocations.map(async (a) => ({
      allocation: a,
      history: await fetchHistoricalAPY(a.pool_address, days),
    }))
  );

  // Simulate daily returns
  const dailyReturns: number[] = [];
  const maxDays = Math.max(...historicalData.map((d) => d.history.length), 1);

  for (let i = 0; i < maxDays; i++) {
    let dayReturn = 0;
    for (const { allocation, history } of historicalData) {
      const weight = allocation.amount_usd / startingCapital;
      const dayData = history[i] ?? history[history.length - 1];
      if (dayData) {
        dayReturn += weight * (dayData.apy / 365 / 100);
      }
    }
    dailyReturns.push(dayReturn);
  }

  // Compute cumulative value
  let cumulative = startingCapital;
  let peak = startingCapital;
  let maxDrawdown = 0;
  let worstDay = 0;
  let daysAboveTarget = 0;

  const targetAprBps = allocations.reduce(
    (s, a) => s + (a.amount_usd * a.expected_apr_bps) / startingCapital,
    0
  );

  for (const ret of dailyReturns) {
    cumulative *= (1 + ret);
    peak = Math.max(peak, cumulative);
    const drawdown = (peak - cumulative) / peak;
    maxDrawdown = Math.max(maxDrawdown, drawdown);
    worstDay = Math.min(worstDay, ret);

    const annualizedBps = ret * 365 * 10000;
    if (annualizedBps >= targetAprBps) daysAboveTarget++;
  }

  const endingCapital = cumulative;
  const realizedAprBps = ((endingCapital / startingCapital - 1) * 365 / days) * 10000;

  return {
    starting_capital: startingCapital,
    ending_capital: endingCapital,
    apr_realized_bps: Math.round(realizedAprBps),
    max_drawdown_bps: Math.round(maxDrawdown * 10000),
    worst_day_bps: Math.round(worstDay * 10000),
    days_above_target: daysAboveTarget,
  };
}
