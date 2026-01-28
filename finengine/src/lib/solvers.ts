import type {
  ClashSuggestion,
  FeasibilityReport,
  FeasibilityStatus,
  Goal,
  UserState,
} from "@/types/finance";
import {
  calculateGoalFutureValue,
  getInflationRate,
  MONTHS_PER_YEAR,
  simulateLifecycle,
  sumAssetValues,
} from "@/hooks/useConsequenceEngine";

// =============================================================================
// FEASIBILITY SOLVER
// =============================================================================

/**
 * Solve goal feasibility using the x + y + z funding model.
 *
 * x = required savings from cash surplus
 * y = funding_loan_amount (debt to take)
 * z = sum of assets to liquidate
 *
 * Equation: FutureCost = x + y + z
 * Therefore: x = FutureCost - y - z
 *
 * The solver checks:
 * 1. If baseline cash at goal date >= x (IMPOSSIBLE if not)
 * 2. If adding the goal causes bankruptcy in retirement (RETIREMENT_RISK if yes)
 * 3. Otherwise FEASIBLE
 */
export function solveGoalFeasibility(
  state: UserState,
  candidateGoal: Goal
): FeasibilityReport {
  // Step 1: Calculate Future Value (inflation-adjusted)
  const futureCost = calculateGoalFutureValue(candidateGoal, state.inflation);

  // Step 2: Calculate asset value to liquidate (z)
  const assetValue = sumAssetValues(
    candidateGoal.funding_asset_ids,
    state.assets
  );

  // Step 3: Calculate Required Savings (x = FV - y - z)
  const loanAmount = candidateGoal.funding_loan_amount;
  const requiredSavings = Math.max(0, futureCost - loanAmount - assetValue);

  // Step 4: Run Baseline simulation (without candidate goal)
  const baseline = simulateLifecycle(state, state.goals);

  // Get available cash at goal target month
  const targetMonth = candidateGoal.target_month;
  const availableCash =
    targetMonth < baseline.cash_trajectory.length
      ? baseline.cash_trajectory[targetMonth]
      : baseline.cash_trajectory[baseline.cash_trajectory.length - 1] ?? 0;

  // Step 5: Check if we have enough cash (IMPOSSIBLE check)
  if (availableCash < requiredSavings) {
    const deficit = requiredSavings - availableCash;
    return {
      status: "IMPOSSIBLE",
      future_cost: futureCost,
      required_savings: requiredSavings,
      available_cash_at_goal: availableCash,
      deficit_amount: deficit,
      bankruptcy_age: null,
      suggestions: generateSuggestions(
        state,
        candidateGoal,
        deficit,
        futureCost,
        requiredSavings,
        availableCash,
        "IMPOSSIBLE"
      ),
    };
  }

  // Step 6: Check Retirement Impact (run simulation WITH the goal)
  const withGoal = simulateLifecycle(state, [...state.goals, candidateGoal]);

  if (!withGoal.is_retirement_safe) {
    return {
      status: "RETIREMENT_RISK",
      future_cost: futureCost,
      required_savings: requiredSavings,
      available_cash_at_goal: availableCash,
      deficit_amount: null,
      bankruptcy_age: withGoal.bankruptcy_age,
      suggestions: generateSuggestions(
        state,
        candidateGoal,
        0,
        futureCost,
        requiredSavings,
        availableCash,
        "RETIREMENT_RISK"
      ),
    };
  }

  // Step 7: All checks passed - FEASIBLE
  return {
    status: "FEASIBLE",
    future_cost: futureCost,
    required_savings: requiredSavings,
    available_cash_at_goal: availableCash,
    deficit_amount: null,
    bankruptcy_age: null,
    suggestions: [],
  };
}

// =============================================================================
// SUGGESTION GENERATORS
// =============================================================================

/**
 * Generate suggestions for resolving a goal clash.
 *
 * 1. DELAY: Find the first month where cash >= required savings
 * 2. LEVERAGE: Calculate additional loan needed to bridge the gap
 * 3. COMPROMISE: Reverse-calculate the max affordable cost
 */
function generateSuggestions(
  state: UserState,
  goal: Goal,
  deficit: number,
  futureCost: number,
  requiredSavings: number,
  availableCash: number,
  failureType: FeasibilityStatus
): ClashSuggestion[] {
  const suggestions: ClashSuggestion[] = [];

  // 1. DELAY: Find first month where we can afford the goal
  const delayResult = findDelayMonths(state, goal, requiredSavings);
  if (delayResult !== null && delayResult > 0) {
    suggestions.push({
      type: "DELAY",
      description: `Delay goal by ${delayResult} month(s) to accumulate enough savings`,
      value: delayResult,
    });
  }

  // 2. LEVERAGE: Calculate additional loan needed (only for IMPOSSIBLE)
  if (failureType === "IMPOSSIBLE" && deficit > 0) {
    const additionalLoan = Math.ceil(deficit);
    suggestions.push({
      type: "LEVERAGE",
      description: `Increase loan amount by ${formatCurrency(additionalLoan)} to bridge the deficit`,
      value: additionalLoan,
    });
  }

  // 3. COMPROMISE: Calculate max affordable cost
  const maxCost = calculateMaxAffordableCost(state, goal, availableCash);
  if (maxCost > 0 && maxCost < goal.cost) {
    suggestions.push({
      type: "COMPROMISE",
      description: `Reduce goal cost to ${formatCurrency(maxCost)} (present value)`,
      value: maxCost,
    });
  }

  return suggestions;
}

/**
 * Find how many additional months are needed to afford the goal.
 * Returns null if the goal is never affordable within the simulation horizon.
 */
function findDelayMonths(
  state: UserState,
  goal: Goal,
  requiredSavings: number
): number | null {
  // Run baseline simulation
  const baseline = simulateLifecycle(state, state.goals);
  const trajectory = baseline.cash_trajectory;

  const originalMonth = goal.target_month;
  const inflationRate = getInflationRate(goal.inflation_category, state.inflation);

  // Search from original target month forward
  for (let month = originalMonth; month < trajectory.length; month++) {
    const cashAtMonth = trajectory[month];

    // Recalculate future cost at the delayed month
    const delayedFutureCost =
      goal.cost * Math.pow(1 + inflationRate, month / MONTHS_PER_YEAR);
    const assetValue = sumAssetValues(goal.funding_asset_ids, state.assets);
    const delayedRequiredSavings = Math.max(
      0,
      delayedFutureCost - goal.funding_loan_amount - assetValue
    );

    if (cashAtMonth >= delayedRequiredSavings) {
      const delayMonths = month - originalMonth;
      if (delayMonths > 0) {
        // Verify this delayed goal doesn't cause retirement risk
        const delayedGoal: Goal = { ...goal, target_month: month };
        const withDelayed = simulateLifecycle(state, [
          ...state.goals,
          delayedGoal,
        ]);
        if (withDelayed.is_retirement_safe) {
          return delayMonths;
        }
      }
    }
  }

  return null; // Never affordable
}

/**
 * Calculate the maximum affordable present-value cost for a goal.
 * This is the reverse of the FV calculation.
 *
 * MaxFV = availableCash + loan + assets
 * MaxPV = MaxFV / (1 + inflation)^years
 */
function calculateMaxAffordableCost(
  state: UserState,
  goal: Goal,
  availableCash: number
): number {
  const inflationRate = getInflationRate(goal.inflation_category, state.inflation);
  const years = goal.target_month / MONTHS_PER_YEAR;

  // Max future value we can afford
  const assetValue = sumAssetValues(goal.funding_asset_ids, state.assets);
  const maxFV = Math.max(0, availableCash) + goal.funding_loan_amount + assetValue;

  // Convert back to present value
  const maxPV = maxFV / Math.pow(1 + inflationRate, years);

  return Math.floor(maxPV); // Round down to be conservative
}

// =============================================================================
// BATCH ANALYSIS
// =============================================================================

/**
 * Analyze feasibility of multiple goals at once.
 * Useful for understanding how goals interact with each other.
 */
export function analyzeMultipleGoals(
  state: UserState,
  candidateGoals: Goal[]
): Map<string, FeasibilityReport> {
  const results = new Map<string, FeasibilityReport>();

  for (const goal of candidateGoals) {
    results.set(goal.id, solveGoalFeasibility(state, goal));
  }

  return results;
}

/**
 * Find the optimal order to achieve goals based on feasibility.
 * Returns goals sorted by: feasible first, then by target_month.
 */
export function suggestGoalOrder(
  state: UserState,
  goals: Goal[]
): { goal: Goal; report: FeasibilityReport }[] {
  const analyzed = goals.map((goal) => ({
    goal,
    report: solveGoalFeasibility(state, goal),
  }));

  // Sort: FEASIBLE first, then by target_month
  analyzed.sort((a, b) => {
    const statusOrder: Record<FeasibilityStatus, number> = {
      FEASIBLE: 0,
      RETIREMENT_RISK: 1,
      IMPOSSIBLE: 2,
    };

    const statusDiff = statusOrder[a.report.status] - statusOrder[b.report.status];
    if (statusDiff !== 0) return statusDiff;

    return a.goal.target_month - b.goal.target_month;
  });

  return analyzed;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Format a number as currency (for suggestion descriptions)
 */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat(undefined, {
    style: "decimal",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Calculate the monthly EMI for a loan amount.
 * Uses standard EMI formula: EMI = P * r * (1+r)^n / ((1+r)^n - 1)
 */
export function calculateEMI(
  principal: number,
  annualInterestRate: number,
  tenureMonths: number
): number {
  if (tenureMonths <= 0 || principal <= 0) return 0;
  if (annualInterestRate <= 0) return principal / tenureMonths;

  const monthlyRate = annualInterestRate / 12;
  const factor = Math.pow(1 + monthlyRate, tenureMonths);

  return (principal * monthlyRate * factor) / (factor - 1);
}

/**
 * Estimate the EMI impact for a goal that will be loan-funded.
 * Useful for setting goal.emiImpact automatically.
 */
export function estimateGoalEMI(
  loanAmount: number,
  annualInterestRate: number = 0.09, // default 9%
  tenureYears: number = 20
): number {
  return calculateEMI(loanAmount, annualInterestRate, tenureYears * 12);
}
