"use client";

import { useFinance } from "@/context/FinanceContext";
import type { GoalType } from "@/types/finance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TYPE_LABEL: Record<GoalType, string> = {
  CONSUMPTION: "Consumption",
  LIFE_EVENT: "Life Event",
  REGIME_CHANGE: "Regime Change",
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

export function GoalList() {
  const { state, removeGoal } = useFinance();

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Goals</CardTitle>
        <p className="text-sm text-zinc-600">Your active goal stack (ordered by priority).</p>
      </CardHeader>
      <CardContent className="space-y-2">
        {state.goals.length === 0 ? (
          <p className="text-sm text-zinc-600">No goals yet. Add one to see a timeline.</p>
        ) : (
          state.goals.map((g) => (
            <div
              key={g.id}
              className="flex items-start justify-between gap-3 rounded-lg border bg-white px-3 py-2"
            >
              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-semibold text-zinc-900">{g.name}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={priorityVariant(g.priority)}>{g.priority}</Badge>
                  <Badge variant="outline">{TYPE_LABEL[g.type]}</Badge>
                  <span className="text-xs text-zinc-600">Cost: {g.cost}</span>
                  {g.type === "REGIME_CHANGE" && g.emiImpact ? (
                    <span className="text-xs text-zinc-600">EMI +{g.emiImpact}/mo</span>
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

