"use client";

import { useFinance } from "@/context/FinanceContext";
import type { GoalType, InflationCategory } from "@/types/finance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TYPE_LABEL: Record<GoalType, string> = {
  CONSUMPTION: "Consumption",
  LIFE_EVENT: "Life Event",
  REGIME_CHANGE: "Regime Change",
};

const INFLATION_LABEL: Record<InflationCategory, string> = {
  GENERIC: "Generic",
  EDUCATION: "Education",
  REAL_ESTATE: "Real Estate",
};

function priorityVariant(priority: "High" | "Medium" | "Low") {
  switch (priority) {
    case "High":
      return "default";
    case "Medium":
      return "secondary";
    case "Low":
      return "outline";
  }
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);
}

export function GoalList() {
  const { state, removeGoal } = useFinance();

  // Sort goals by target month
  const sortedGoals = [...state.goals].sort((a, b) => a.target_month - b.target_month);

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Goals</CardTitle>
        <p className="text-sm text-zinc-600">
          Your goals sorted by target date.
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {sortedGoals.length === 0 ? (
          <p className="text-sm text-zinc-600">No goals yet. Add one to see a timeline.</p>
        ) : (
          sortedGoals.map((g) => (
            <div
              key={g.id}
              className="flex items-start justify-between gap-3 rounded-lg border bg-white px-3 py-2"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-zinc-900">{g.name}</p>
                  <span className="text-xs text-zinc-500">
                    in {g.target_month} mo
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={priorityVariant(g.priority)}>{g.priority}</Badge>
                  <Badge variant="outline">{TYPE_LABEL[g.type]}</Badge>
                  <Badge variant="outline">{INFLATION_LABEL[g.inflation_category]}</Badge>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                  <span>Cost: {formatCurrency(g.cost)}</span>
                  {g.funding_loan_amount > 0 && (
                    <span>Loan: {formatCurrency(g.funding_loan_amount)}</span>
                  )}
                  {g.funding_asset_ids.length > 0 && (
                    <span>Assets: {g.funding_asset_ids.length}</span>
                  )}
                  {g.type === "REGIME_CHANGE" && g.emiImpact ? (
                    <span>EMI: +{formatCurrency(g.emiImpact)}/mo</span>
                  ) : null}
                </div>
              </div>
              <Button type="button" variant="ghost" onClick={() => removeGoal(g.id)}>
                Remove
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
