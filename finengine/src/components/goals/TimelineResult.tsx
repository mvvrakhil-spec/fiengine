"use client";

import { useMemo } from "react";
import { useFinance } from "@/context/FinanceContext";
import { useConsequenceEngine } from "@/hooks/useConsequenceEngine";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { GoalFundingStatus } from "@/types/finance";

function addMonthsToNow(months: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d;
}

function formatMonthYear(d: Date) {
  return d.toLocaleString(undefined, { month: "short", year: "numeric" });
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);
}

function statusBadgeVariant(status: GoalFundingStatus) {
  switch (status) {
    case "ON_TRACK":
      return "default";
    case "DELAYED":
      return "secondary";
    case "UNFUNDED":
      return "outline";
    default:
      return "secondary";
  }
}

export function TimelineResult() {
  const { state } = useFinance();
  const engine = useConsequenceEngine(state);

  const summaryLine = useMemo(() => {
    const years = Math.round(engine.timeline_months / 12);
    if (engine.is_retirement_safe) {
      return `Simulation: ${years} years. Retirement is financially safe.`;
    }
    if (engine.bankruptcy_age !== null) {
      return `Simulation: ${years} years. Warning: Cash runs out at age ${engine.bankruptcy_age.toFixed(1)}.`;
    }
    return `Simulation: ${years} years.`;
  }, [engine.timeline_months, engine.is_retirement_safe, engine.bankruptcy_age]);

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Timeline</CardTitle>
        <p className="text-sm text-zinc-600">{summaryLine}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Retirement Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-zinc-700">Retirement Safety</span>
          <Badge variant={engine.is_retirement_safe ? "default" : "secondary"}>
            {engine.is_retirement_safe ? "Safe" : "At Risk"}
          </Badge>
        </div>

        {engine.bankruptcy_age !== null && (
          <div className="rounded-lg border bg-rose-50 p-3">
            <p className="text-sm font-semibold text-rose-900">Bankruptcy Warning</p>
            <p className="mt-1 text-sm text-rose-800">
              Based on current projections, cash reserves will be depleted at age{" "}
              <span className="font-semibold">{engine.bankruptcy_age.toFixed(1)}</span>.
            </p>
          </div>
        )}

        <Separator />

        {/* Goals Status */}
        {state.goals.length === 0 ? (
          <p className="text-sm text-zinc-600">
            Add a goal to see its projected achievement date and funding breakdown.
          </p>
        ) : engine.goals_status.length === 0 ? (
          <p className="text-sm text-zinc-600">
            No goal status available. Goals may be scheduled beyond the simulation horizon.
          </p>
        ) : (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-zinc-900">Goal Status</h4>
            {engine.goals_status.map((gs) => {
              const targetDate = addMonthsToNow(gs.target_month);
              return (
                <div
                  key={gs.goal_id}
                  className="rounded-lg border bg-white px-3 py-2 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-zinc-900">{gs.goal_name}</p>
                    <Badge variant={statusBadgeVariant(gs.status)}>{gs.status}</Badge>
                  </div>

                  <div className="text-xs text-zinc-600 space-y-1">
                    <p>
                      <span className="font-medium">Target:</span> {formatMonthYear(targetDate)} (
                      {gs.target_month} months)
                    </p>
                    <p>
                      <span className="font-medium">Future Cost:</span>{" "}
                      {formatCurrency(gs.future_cost)}
                    </p>
                    {gs.status === "ON_TRACK" && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <span className="font-medium">Funding:</span>
                        </span>
                        <Badge variant="outline" className="text-xs">
                          Savings: {formatCurrency(gs.funded_by.savings)}
                        </Badge>
                        {gs.funded_by.loan > 0 && (
                          <Badge variant="outline" className="text-xs">
                            Loan: {formatCurrency(gs.funded_by.loan)}
                          </Badge>
                        )}
                        {gs.funded_by.assets > 0 && (
                          <Badge variant="outline" className="text-xs">
                            Assets: {formatCurrency(gs.funded_by.assets)}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
