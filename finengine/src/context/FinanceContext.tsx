"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import type {
  Asset,
  Goal,
  InflationSettings,
  LifeEvents,
  Loan,
  UserState,
} from "@/types/finance";
import { DEFAULT_USER_STATE } from "@/types/finance";

// =============================================================================
// CONTEXT TYPE
// =============================================================================

type FinanceContextValue = {
  state: UserState;

  // Field updates
  updateField: <K extends keyof UserState>(key: K, value: UserState[K]) => void;

  // Life events
  updateLifeEvents: (updates: Partial<LifeEvents>) => void;

  // Inflation settings
  updateInflation: (updates: Partial<InflationSettings>) => void;

  // Goal CRUD
  addGoal: (goal: Omit<Goal, "id">) => void;
  updateGoal: (goalId: string, updates: Partial<Omit<Goal, "id">>) => void;
  removeGoal: (goalId: string) => void;

  // Asset CRUD
  addAsset: (asset: Omit<Asset, "id">) => void;
  updateAsset: (assetId: string, updates: Partial<Omit<Asset, "id">>) => void;
  removeAsset: (assetId: string) => void;

  // Loan CRUD
  addLoan: (loan: Omit<Loan, "id">) => void;
  updateLoan: (loanId: string, updates: Partial<Omit<Loan, "id">>) => void;
  removeLoan: (loanId: string) => void;

  // Reset
  reset: () => void;
};

const FinanceContext = createContext<FinanceContextValue | null>(null);

// =============================================================================
// UTILITIES
// =============================================================================

function uid(): string {
  // Prefer Web Crypto when available (browser); fall back to a simple unique string.
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

// =============================================================================
// PROVIDER
// =============================================================================

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<UserState>(DEFAULT_USER_STATE);

  const value = useMemo<FinanceContextValue>(() => {
    return {
      state,

      // Generic field update
      updateField: (key, value) =>
        setState((prev) => ({
          ...prev,
          [key]: value,
        })),

      // Life events update
      updateLifeEvents: (updates) =>
        setState((prev) => ({
          ...prev,
          life_events: {
            ...prev.life_events,
            ...updates,
          },
        })),

      // Inflation settings update
      updateInflation: (updates) =>
        setState((prev) => ({
          ...prev,
          inflation: {
            ...prev.inflation,
            ...updates,
          },
        })),

      // Goal CRUD
      addGoal: (goal) =>
        setState((prev) => ({
          ...prev,
          goals: [...prev.goals, { ...goal, id: uid() }],
        })),

      updateGoal: (goalId, updates) =>
        setState((prev) => ({
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === goalId ? { ...g, ...updates } : g
          ),
        })),

      removeGoal: (goalId) =>
        setState((prev) => ({
          ...prev,
          goals: prev.goals.filter((g) => g.id !== goalId),
        })),

      // Asset CRUD
      addAsset: (asset) =>
        setState((prev) => ({
          ...prev,
          assets: [...prev.assets, { ...asset, id: uid() }],
        })),

      updateAsset: (assetId, updates) =>
        setState((prev) => ({
          ...prev,
          assets: prev.assets.map((a) =>
            a.id === assetId ? { ...a, ...updates } : a
          ),
        })),

      removeAsset: (assetId) =>
        setState((prev) => ({
          ...prev,
          assets: prev.assets.filter((a) => a.id !== assetId),
        })),

      // Loan CRUD
      addLoan: (loan) =>
        setState((prev) => ({
          ...prev,
          loans: [...prev.loans, { ...loan, id: uid() }],
        })),

      updateLoan: (loanId, updates) =>
        setState((prev) => ({
          ...prev,
          loans: prev.loans.map((l) =>
            l.id === loanId ? { ...l, ...updates } : l
          ),
        })),

      removeLoan: (loanId) =>
        setState((prev) => ({
          ...prev,
          loans: prev.loans.filter((l) => l.id !== loanId),
        })),

      // Reset to defaults
      reset: () => setState(DEFAULT_USER_STATE),
    };
  }, [state]);

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

// =============================================================================
// HOOK
// =============================================================================

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error("useFinance must be used within FinanceProvider");
  }
  return ctx;
}

// =============================================================================
// HELPER HOOKS
// =============================================================================

/**
 * Convenience hook for accessing just the user state
 */
export function useFinanceState(): UserState {
  const { state } = useFinance();
  return state;
}

/**
 * Convenience hook for accessing life events
 */
export function useLifeEvents(): LifeEvents {
  const { state } = useFinance();
  return state.life_events;
}

/**
 * Convenience hook for accessing inflation settings
 */
export function useInflationSettings(): InflationSettings {
  const { state } = useFinance();
  return state.inflation;
}
