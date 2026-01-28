"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import type { Asset, Goal, Loan, UserState } from "@/types/finance";
import { DEFAULT_USER_STATE } from "@/types/finance";

type FinanceContextValue = {
  state: UserState;
  updateField: <K extends keyof UserState>(key: K, value: UserState[K]) => void;
  addGoal: (goal: Omit<Goal, "id">) => void;
  removeGoal: (goalId: string) => void;
  addAsset: (asset: Omit<Asset, "id">) => void;
  removeAsset: (assetId: string) => void;
  addLoan: (loan: Omit<Loan, "id">) => void;
  removeLoan: (loanId: string) => void;
  reset: () => void;
};

const FinanceContext = createContext<FinanceContextValue | null>(null);

function uid() {
  // Prefer Web Crypto when available (browser); fall back to a simple unique string.
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<UserState>(DEFAULT_USER_STATE);

  const value = useMemo<FinanceContextValue>(() => {
    return {
      state,
      updateField: (key, value) =>
        setState((prev) => ({
          ...prev,
          [key]: value,
        })),
      addGoal: (goal) =>
        setState((prev) => ({
          ...prev,
          goals: [...prev.goals, { ...goal, id: uid() }],
        })),
      removeGoal: (goalId) =>
        setState((prev) => ({
          ...prev,
          goals: prev.goals.filter((g) => g.id !== goalId),
        })),
      addAsset: (asset) =>
        setState((prev) => ({
          ...prev,
          assets: [...prev.assets, { ...asset, id: uid() }],
        })),
      removeAsset: (assetId) =>
        setState((prev) => ({
          ...prev,
          assets: prev.assets.filter((a) => a.id !== assetId),
        })),
      addLoan: (loan) =>
        setState((prev) => ({
          ...prev,
          loans: [...prev.loans, { ...loan, id: uid() }],
        })),
      removeLoan: (loanId) =>
        setState((prev) => ({
          ...prev,
          loans: prev.loans.filter((l) => l.id !== loanId),
        })),
      reset: () => setState(DEFAULT_USER_STATE),
    };
  }, [state]);

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used within FinanceProvider");
  return ctx;
}

