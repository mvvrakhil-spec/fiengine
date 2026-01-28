// =============================================================================
// ENUMS & BASIC TYPES
// =============================================================================

export type GoalPriority = "High" | "Medium" | "Low";

export type GoalType = "CONSUMPTION" | "LIFE_EVENT" | "REGIME_CHANGE";

/** Inflation categories for goal cost projection */
export type InflationCategory = "GENERIC" | "EDUCATION" | "REAL_ESTATE";

/** Feasibility status for goal solver */
export type FeasibilityStatus = "FEASIBLE" | "IMPOSSIBLE" | "RETIREMENT_RISK";

/** Goal funding status in simulation results */
export type GoalFundingStatus = "ON_TRACK" | "DELAYED" | "UNFUNDED";

/** Suggestion type for clash resolution */
export type SuggestionType = "DELAY" | "LEVERAGE" | "COMPROMISE";

// =============================================================================
// INFLATION & LIFECYCLE SETTINGS
// =============================================================================

/** Inflation settings per category (annual rates as decimals) */
export interface InflationSettings {
  generic: number; // default 0.06 (6%)
  education: number; // default 0.10 (10%)
  real_estate: number; // default 0.06 (6%)
}

/** Life event settings for lifecycle simulation */
export interface LifeEvents {
  current_age: number;
  retirement_age: number; // default 60
  life_expectancy: number; // default 90
}

// =============================================================================
// CORE ENTITIES
// =============================================================================

export interface Asset {
  id: string;
  type: string;
  currentValue: number;
  /** Age of the asset in years */
  age: number;
}

export interface Loan {
  id: string;
  name: string;
  emi: number;
  /** Remaining tenure in months - loan EMI stops after this many months */
  remaining_tenure_months: number;
}

export interface Goal {
  id: string;
  name: string;
  /** Present value cost of the goal */
  cost: number;
  /** Target month from now when the goal should be achieved */
  target_month: number;
  priority: GoalPriority;
  type: GoalType;
  /** Category for inflation calculation */
  inflation_category: InflationCategory;
  /** Amount to be funded via loan (y in x+y+z equation) */
  funding_loan_amount: number;
  /** Asset IDs to liquidate for funding (z in x+y+z equation) */
  funding_asset_ids: string[];
  /**
   * For goals that add recurring EMI (e.g., home loan after house purchase).
   * This EMI starts after the goal is achieved.
   */
  emiImpact?: number;
  /** Tenure for the new EMI in months (if emiImpact is set) */
  emiTenureMonths?: number;
}

// =============================================================================
// USER STATE
// =============================================================================

export interface UserState {
  cash: number;
  income: number;
  expenses: number;
  /** Annual income growth rate (decimal, e.g., 0.08 for 8%) */
  income_growth: number;
  /** Annual expense growth rate (decimal, e.g., 0.08 for 8%) */
  expense_growth: number;
  /** Lifecycle settings */
  life_events: LifeEvents;
  /** Inflation settings per category */
  inflation: InflationSettings;
  loans: Loan[];
  assets: Asset[];
  goals: Goal[];
}

// =============================================================================
// ENGINE OUTPUT TYPES
// =============================================================================

/** Status of a single goal in the simulation */
export interface GoalStatus {
  goal_id: string;
  goal_name: string;
  status: GoalFundingStatus;
  /** Inflation-adjusted future cost */
  future_cost: number;
  target_month: number;
  /** Breakdown of how the goal is funded */
  funded_by: {
    savings: number; // x
    loan: number; // y
    assets: number; // z
  };
}

/** Main engine result from lifecycle simulation */
export interface EngineResult {
  /** Total months in the simulation (until life_expectancy) */
  timeline_months: number;
  /** True if cash never goes below 0 throughout retirement */
  is_retirement_safe: boolean;
  /** Age at which cash first goes negative (null if always positive) */
  bankruptcy_age: number | null;
  /** Status of each goal */
  goals_status: GoalStatus[];
  /** Monthly cash balance trajectory for charting */
  cash_trajectory: number[];
}

// =============================================================================
// FEASIBILITY SOLVER TYPES
// =============================================================================

/** Suggestion for resolving a goal clash */
export interface ClashSuggestion {
  type: SuggestionType;
  description: string;
  /** Months for DELAY, amount for LEVERAGE/COMPROMISE */
  value: number;
}

/** Report from the feasibility solver */
export interface FeasibilityReport {
  status: FeasibilityStatus;
  /** Inflation-adjusted future cost of the goal */
  future_cost: number;
  /** Required savings amount (x in x+y+z) */
  required_savings: number;
  /** Cash available at goal date in baseline scenario */
  available_cash_at_goal: number;
  /** Deficit amount if IMPOSSIBLE */
  deficit_amount: number | null;
  /** Age at bankruptcy if RETIREMENT_RISK */
  bankruptcy_age: number | null;
  /** Suggested alternatives if not feasible */
  suggestions: ClashSuggestion[];
}

// =============================================================================
// DEFAULTS
// =============================================================================

export const DEFAULT_INFLATION_SETTINGS: InflationSettings = {
  generic: 0.06,
  education: 0.10,
  real_estate: 0.06,
};

export const DEFAULT_LIFE_EVENTS: LifeEvents = {
  current_age: 30,
  retirement_age: 60,
  life_expectancy: 90,
};

export const DEFAULT_USER_STATE: UserState = {
  cash: 250000,
  income: 150000,
  expenses: 80000,
  income_growth: 0.08,
  expense_growth: 0.08,
  life_events: DEFAULT_LIFE_EVENTS,
  inflation: DEFAULT_INFLATION_SETTINGS,
  loans: [],
  assets: [],
  goals: [],
};

// =============================================================================
// MIGRATION HELPERS (for backwards compatibility)
// =============================================================================

/** Legacy Goal interface (v1) */
export interface LegacyGoal {
  id: string;
  name: string;
  cost: number;
  priority: GoalPriority;
  type: GoalType;
  emiImpact?: number;
}

/** Legacy UserState interface (v1) */
export interface LegacyUserState {
  cash: number;
  income: number;
  expenses: number;
  income_growth: number;
  expense_growth: number;
  buffer_target_months: number;
  loans: { id: string; name: string; emi: number }[];
  assets: Asset[];
  goals: LegacyGoal[];
}

/** Migrate a v1 Goal to v2 Goal */
export function migrateGoalToV2(oldGoal: LegacyGoal): Goal {
  return {
    ...oldGoal,
    target_month: 12, // default 1 year
    inflation_category: "GENERIC",
    funding_loan_amount: 0,
    funding_asset_ids: [],
  };
}

/** Migrate a v1 Loan to v2 Loan */
export function migrateLoanToV2(oldLoan: {
  id: string;
  name: string;
  emi: number;
}): Loan {
  return {
    ...oldLoan,
    remaining_tenure_months: 12 * 20, // default 20 years
  };
}

/** Migrate a v1 UserState to v2 UserState */
export function migrateUserStateToV2(oldState: LegacyUserState): UserState {
  return {
    cash: oldState.cash,
    income: oldState.income,
    expenses: oldState.expenses,
    income_growth: oldState.income_growth,
    expense_growth: oldState.expense_growth,
    life_events: DEFAULT_LIFE_EVENTS,
    inflation: DEFAULT_INFLATION_SETTINGS,
    loans: oldState.loans.map(migrateLoanToV2),
    assets: oldState.assets,
    goals: oldState.goals.map(migrateGoalToV2),
  };
}
