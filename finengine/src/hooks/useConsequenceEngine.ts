import { useMemo } from "react";
import type {
  Asset,
  EngineResult,
  Goal,
  GoalFundingStatus,
  GoalStatus,
  InflationCategory,
  InflationSettings,
  Loan,
  UserState,
} from "@/types/finance";

// =============================================================================
// CONSTANTS
// =============================================================================

const MONTHS_PER_YEAR = 12;

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Get inflation rate for a specific category
 */
export function getInflationRate(
  category: InflationCategory,
  settings: InflationSettings
): number {
  switch (category) {
    case "EDUCATION":
      return settings.education;
    case "REAL_ESTATE":
      return settings.real_estate;
    case "GENERIC":
    default:
      return settings.generic;
  }
}

/**
 * Calculate future value with compound inflation
 * FV = PV * (1 + rate)^years
 */
export function calculateFutureValue(
  presentValue: number,
  annualInflationRate: number,
  months: number
): number {
  const years = months / MONTHS_PER_YEAR;
  return presentValue * Math.pow(1 + annualInflationRate, years);
}

/**
 * Calculate future value for a goal based on its inflation category
 */
export function calculateGoalFutureValue(
  goal: Goal,
  inflationSettings: InflationSettings
): number {
  const rate = getInflationRate(goal.inflation_category, inflationSettings);
  return calculateFutureValue(goal.cost, rate, goal.target_month);
}

/**
 * Sum current values of assets by their IDs
 */
export function sumAssetValues(assetIds: string[], assets: Asset[]): number {
  const assetMap = new Map(assets.map((a) => [a.id, a]));
  return assetIds.reduce((sum, id) => {
    const asset = assetMap.get(id);
    return sum + (asset?.currentValue ?? 0);
  }, 0);
}

/**
 * Calculate total active loan EMIs at a given month
 * Loans stop contributing EMI after their tenure expires
 */
export function sumActiveLoanEMIs(
  loans: Loan[],
  currentMonth: number,
  /** Additional EMIs added by achieved goals: Map<startMonth, {emi, tenureMonths}> */
  goalEMIs: Map<number, { emi: number; tenureMonths: number }> = new Map()
): number {
  // Base loans
  let totalEMI = loans.reduce((sum, loan) => {
    if (currentMonth < loan.remaining_tenure_months) {
      return sum + loan.emi;
    }
    return sum;
  }, 0);

  // Goal-triggered EMIs
  for (const [startMonth, { emi, tenureMonths }] of goalEMIs.entries()) {
    if (currentMonth >= startMonth && currentMonth < startMonth + tenureMonths) {
      totalEMI += emi;
    }
  }

  return totalEMI;
}

/**
 * Clamp to non-negative (used for cash values)
 */
function clampNonNegative(n: number): number {
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

// =============================================================================
// LIFECYCLE SIMULATION ENGINE
// =============================================================================

export interface SimulationOptions {
  /** Starting date for the simulation (defaults to now) */
  startDate?: Date;
}

/**
 * Run a lifecycle simulation from current age to life expectancy.
 *
 * Phase 1 (Working): Income grows annually, expenses grow annually
 * Phase 2 (Retired): Income = 0, expenses continue to grow
 *
 * Goals are processed at their target_month:
 * - Deduct required savings (x = FV - loan - assets)
 * - Add new EMI if goal has emiImpact
 * - Remove liquidated assets from pool
 */
export function simulateLifecycle(
  state: UserState,
  goalsToInclude: Goal[],
  options: SimulationOptions = {}
): EngineResult {
  const { current_age, retirement_age, life_expectancy } = state.life_events;

  // Validation
  if (current_age >= life_expectancy) {
    return {
      timeline_months: 0,
      is_retirement_safe: true,
      bankruptcy_age: null,
      goals_status: [],
      cash_trajectory: [state.cash],
    };
  }

  const totalMonths = (life_expectancy - current_age) * MONTHS_PER_YEAR;
  const retirementMonth = Math.max(
    0,
    (retirement_age - current_age) * MONTHS_PER_YEAR
  );

  // Mutable simulation state
  let cash = clampNonNegative(state.cash);
  let income = state.income;
  let expenses = state.expenses;

  // Track assets that can be liquidated
  const availableAssets = new Map<string, Asset>(
    state.assets.map((a) => [a.id, { ...a }])
  );

  // Track EMIs added by goals: Map<startMonth, {emi, tenureMonths}>
  const goalEMIs = new Map<number, { emi: number; tenureMonths: number }>();

  // Index goals by target month for efficient lookup
  const goalsByMonth = new Map<number, Goal[]>();
  for (const goal of goalsToInclude) {
    const month = goal.target_month;
    if (!goalsByMonth.has(month)) {
      goalsByMonth.set(month, []);
    }
    goalsByMonth.get(month)!.push(goal);
  }

  // Output tracking
  const cashTrajectory: number[] = [];
  let bankruptcyAge: number | null = null;
  const goalOutcomes = new Map<
    string,
    {
      status: GoalFundingStatus;
      futureCost: number;
      fundedBy: { savings: number; loan: number; assets: number };
    }
  >();

  // Initialize goal outcomes as UNFUNDED
  for (const goal of goalsToInclude) {
    const futureCost = calculateGoalFutureValue(goal, state.inflation);
    goalOutcomes.set(goal.id, {
      status: "UNFUNDED",
      futureCost,
      fundedBy: { savings: 0, loan: 0, assets: 0 },
    });
  }

  // ==========================================================================
  // MAIN SIMULATION LOOP
  // ==========================================================================

  for (let month = 0; month <= totalMonths; month++) {
    // --- PHASE CHECK ---
    const isRetired = month >= retirementMonth;
    const currentIncome = isRetired ? 0 : income;

    // --- CALCULATE CURRENT EMI ---
    const currentEMI = sumActiveLoanEMIs(state.loans, month, goalEMIs);

    // --- MONTHLY CASH FLOW ---
    const surplus = currentIncome - expenses - currentEMI;
    cash += surplus;

    // --- GOAL EVENTS AT THIS MONTH ---
    const goalsThisMonth = goalsByMonth.get(month);
    if (goalsThisMonth) {
      for (const goal of goalsThisMonth) {
        const outcome = goalOutcomes.get(goal.id)!;
        const futureCost = outcome.futureCost;

        // Calculate asset value to liquidate
        let assetValue = 0;
        for (const assetId of goal.funding_asset_ids) {
          const asset = availableAssets.get(assetId);
          if (asset) {
            assetValue += asset.currentValue;
            availableAssets.delete(assetId); // Remove from pool
          }
        }

        // Calculate required savings: x = FV - y - z
        const loanAmount = goal.funding_loan_amount;
        const requiredSavings = Math.max(0, futureCost - loanAmount - assetValue);

        // Check if we can afford it
        if (cash >= requiredSavings) {
          // Deduct from cash
          cash -= requiredSavings;

          // Add new EMI if goal triggers one
          if (goal.emiImpact && goal.emiImpact > 0) {
            goalEMIs.set(month, {
              emi: goal.emiImpact,
              tenureMonths: goal.emiTenureMonths ?? 12 * 20, // default 20 years
            });
          }

          outcome.status = "ON_TRACK";
          outcome.fundedBy = {
            savings: requiredSavings,
            loan: loanAmount,
            assets: assetValue,
          };
        } else {
          // Can't afford - mark as delayed/unfunded
          outcome.status = cash > 0 ? "DELAYED" : "UNFUNDED";
          outcome.fundedBy = {
            savings: 0,
            loan: 0,
            assets: 0,
          };
        }
      }
    }

    // --- BANKRUPTCY CHECK ---
    if (cash < 0 && bankruptcyAge === null) {
      bankruptcyAge = current_age + month / MONTHS_PER_YEAR;
    }

    // Record cash at end of month
    cashTrajectory.push(cash);

    // --- ANNUAL GROWTH (apply at year boundaries) ---
    if (month > 0 && month % MONTHS_PER_YEAR === 0) {
      if (!isRetired) {
        income *= 1 + state.income_growth;
      }
      // Expenses grow in both phases
      expenses *= 1 + state.expense_growth;
    }
  }

  // ==========================================================================
  // BUILD RESULT
  // ==========================================================================

  const goalsStatus: GoalStatus[] = goalsToInclude.map((goal) => {
    const outcome = goalOutcomes.get(goal.id)!;
    return {
      goal_id: goal.id,
      goal_name: goal.name,
      status: outcome.status,
      future_cost: outcome.futureCost,
      target_month: goal.target_month,
      funded_by: outcome.fundedBy,
    };
  });

  // Retirement is safe if we never went bankrupt OR if bankruptcy only happened
  // before retirement (which is still a problem but not "retirement" risk)
  const isRetirementSafe =
    bankruptcyAge === null || bankruptcyAge < current_age;

  return {
    timeline_months: totalMonths,
    is_retirement_safe: isRetirementSafe,
    bankruptcy_age: bankruptcyAge,
    goals_status: goalsStatus,
    cash_trajectory: cashTrajectory,
  };
}

// =============================================================================
// REACT HOOK
// =============================================================================

/**
 * React hook for the lifecycle consequence engine.
 * Returns memoized simulation results that update when state changes.
 */
export function useConsequenceEngine(state: UserState): EngineResult {
  return useMemo(
    () => simulateLifecycle(state, state.goals),
    [state]
  );
}

// =============================================================================
// UTILITY EXPORTS (for use by solvers.ts)
// =============================================================================

export { MONTHS_PER_YEAR };
