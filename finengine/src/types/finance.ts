export type GoalPriority = "High" | "Medium" | "Low";

export type GoalType = "CONSUMPTION" | "LIFE_EVENT" | "REGIME_CHANGE";

export interface Goal {
  id: string;
  name: string;
  cost: number;
  priority: GoalPriority;
  type: GoalType;
  /**
   * For `REGIME_CHANGE` goals, represent added monthly EMI impact (optional).
   * This is kept optional so the UI can start simple and still model EMI changes.
   */
  emiImpact?: number;
}

export interface Asset {
  id: string;
  type: string;
  currentValue: number;
  age: number;
}

export interface Loan {
  id: string;
  name: string;
  emi: number;
}

export interface UserState {
  cash: number;
  income: number;
  expenses: number;
  income_growth: number; // default 0.08
  expense_growth: number; // default 0.08
  buffer_target_months: number;
  loans: Loan[];
  assets: Asset[];
  goals: Goal[];
}

export interface GoalTimeline {
  goalId: string;
  goalName: string;
  achievableDate: Date;
  monthsToAchieve: number;
  /**
   * If computed in a comparison mode, indicates how many months later this goal
   * becomes achievable relative to a baseline scenario.
   */
  delayFromBaselineMonths?: number;
}

export const DEFAULT_USER_STATE: UserState = {
  cash: 250000,
  income: 150000,
  expenses: 80000,
  income_growth: 0.08,
  expense_growth: 0.08,
  buffer_target_months: 6,
  loans: [],
  assets: [],
  goals: [],
};

