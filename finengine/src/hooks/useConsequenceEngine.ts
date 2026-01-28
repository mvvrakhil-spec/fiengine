import { useMemo } from "react";
import type { Goal, GoalTimeline, GoalType, UserState } from "@/types/finance";

const MONTHS_PER_YEAR = 12;

function addMonths(date: Date, monthsToAdd: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + monthsToAdd);
  return d;
}

function priorityRank(priority: Goal["priority"]) {
  switch (priority) {
    case "High":
      return 0;
    case "Medium":
      return 1;
    case "Low":
      return 2;
    default:
      return 999;
  }
}

function clampNonNegative(n: number) {
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

export type EngineWarningCode =
  | "NEGATIVE_SURPLUS"
  | "BUFFER_UNREACHABLE"
  | "GOALS_UNREACHABLE";

export interface EngineWarning {
  code: EngineWarningCode;
  message: string;
}

export interface EngineResult {
  totalLoanEmi: number;
  trueSurplus: number;
  bufferTarget: number;
  bufferDeficit: number;
  bufferIsFull: boolean;
  bufferMonthsToFill: number | null;
  timelines: GoalTimeline[];
  warnings: EngineWarning[];
}

export function simulateConsequenceEngine(
  state: UserState,
  startDate = new Date(),
) {
  const warnings: EngineWarning[] = [];

  const baseLoanEmi = state.loans.reduce((sum, l) => sum + (l.emi || 0), 0);
  const trueSurplusNow = state.income - state.expenses - baseLoanEmi;

  const bufferTarget = clampNonNegative(state.expenses * state.buffer_target_months);
  const bufferDeficit = Math.max(0, bufferTarget - state.cash);

  if (trueSurplusNow <= 0) {
    warnings.push({
      code: "NEGATIVE_SURPLUS",
      message:
        "Your True Surplus is non-positive. The Safety Buffer and goals may be unreachable unless income increases or expenses/EMIs decrease.",
    });
  }

  // Month-by-month simulation, respecting:
  // - Surplus fills buffer first
  // - Only when buffer is full does money flow to goals
  let month = 0;
  let income = state.income;
  let expenses = state.expenses;
  let loanEmi = baseLoanEmi;

  const assetsPoolInitial = state.assets.reduce(
    (sum, a) => sum + (a.currentValue || 0),
    0,
  );
  let assetsPool = clampNonNegative(assetsPoolInitial);

  // cash is total liquid cash. We never let goals spend below bufferTarget once full.
  let cash = clampNonNegative(state.cash);

  const applyAnnualGrowthIfNeeded = () => {
    if (month > 0 && month % MONTHS_PER_YEAR === 0) {
      income *= 1 + state.income_growth;
      expenses *= 1 + state.expense_growth;
    }
  };

  const monthlySurplus = () => income - expenses - loanEmi;

  let bufferMonthsToFill: number | null = null;
  if (cash >= bufferTarget) {
    bufferMonthsToFill = 0;
  } else {
    // Fill buffer first.
    // If surplus is <= 0, this may not terminate; cap iterations.
    const MAX_MONTHS = 12 * 80; // 80 years safety cap
    while (cash < bufferTarget && month < MAX_MONTHS) {
      const s = monthlySurplus();
      if (s <= 0) {
        warnings.push({
          code: "BUFFER_UNREACHABLE",
          message:
            "With current numbers, your Safety Buffer cannot be filled (True Surplus ≤ 0).",
        });
        bufferMonthsToFill = null;
        break;
      }
      cash += s;
      month += 1;
      applyAnnualGrowthIfNeeded();
    }
    if (cash >= bufferTarget) bufferMonthsToFill = month;
  }

  const bufferIsFull = cash >= bufferTarget;

  // If buffer isn't full, goals don't receive flows yet.
  if (!bufferIsFull) {
    return {
      totalLoanEmi: baseLoanEmi,
      trueSurplus: trueSurplusNow,
      bufferTarget,
      bufferDeficit,
      bufferIsFull,
      bufferMonthsToFill,
      timelines: [],
      warnings,
    };
  }

  // Once buffer is full, only cash above bufferTarget is allocatable to goals.
  let goalCash = cash - bufferTarget;

  // Sort goals by priority (stable).
  const goalsSorted = [...state.goals].sort((a, b) => {
    const pr = priorityRank(a.priority) - priorityRank(b.priority);
    return pr !== 0 ? pr : 0;
  });

  const timelines: GoalTimeline[] = [];

  const isLifeEvent = (t: GoalType) => t === "LIFE_EVENT";
  const isRegimeChange = (t: GoalType) => t === "REGIME_CHANGE";

  const MAX_MONTHS = 12 * 80; // 80 years safety cap

  for (const goal of goalsSorted) {
    // Keep simulating until we can fund this goal.
    while (goalCash < goal.cost && month < MAX_MONTHS) {
      const s = monthlySurplus();
      if (s <= 0) {
        warnings.push({
          code: "GOALS_UNREACHABLE",
          message:
            "With current numbers, goals are not progressing (monthly surplus ≤ 0 once buffer is full).",
        });
        break;
      }

      goalCash += s;
      month += 1;
      applyAnnualGrowthIfNeeded();
    }

    if (goalCash < goal.cost) {
      // Try liquidating assets for LIFE_EVENT goals.
      if (isLifeEvent(goal.type) && goalCash + assetsPool >= goal.cost) {
        const needed = goal.cost - goalCash;
        const used = Math.min(assetsPool, needed);
        assetsPool -= used;
        goalCash += used;
      }
    }

    if (goalCash >= goal.cost) {
      goalCash -= goal.cost;
      timelines.push({
        goalId: goal.id,
        goalName: goal.name,
        achievableDate: addMonths(startDate, month),
        monthsToAchieve: month,
      });

      if (isRegimeChange(goal.type) && goal.emiImpact && goal.emiImpact > 0) {
        loanEmi += goal.emiImpact;
      }
    } else {
      // Unreachable within cap
      timelines.push({
        goalId: goal.id,
        goalName: goal.name,
        achievableDate: addMonths(startDate, MAX_MONTHS),
        monthsToAchieve: MAX_MONTHS,
      });
    }
  }

  return {
    totalLoanEmi: baseLoanEmi,
    trueSurplus: trueSurplusNow,
    bufferTarget,
    bufferDeficit,
    bufferIsFull,
    bufferMonthsToFill,
    timelines,
    warnings,
  };
}

export function computeDelayImpact(
  state: UserState,
  candidateGoal: Goal,
  startDate = new Date(),
) {
  const baseline = simulateConsequenceEngine(state, startDate);
  const withCandidate = simulateConsequenceEngine(
    { ...state, goals: [...state.goals, candidateGoal] },
    startDate,
  );

  const baselineById = new Map(baseline.timelines.map((t) => [t.goalId, t]));
  const withById = new Map(withCandidate.timelines.map((t) => [t.goalId, t]));

  const delaysByGoalId: Record<string, number> = {};
  for (const [goalId, baseT] of baselineById.entries()) {
    const withT = withById.get(goalId);
    if (!withT) continue;
    const delta = withT.monthsToAchieve - baseT.monthsToAchieve;
    delaysByGoalId[goalId] = Math.max(0, delta);
  }

  return {
    baseline,
    withCandidate,
    delaysByGoalId,
    candidateTimeline: withById.get(candidateGoal.id) ?? null,
  };
}

export function useConsequenceEngine(state: UserState): EngineResult {
  return useMemo(() => simulateConsequenceEngine(state), [state]);
}

