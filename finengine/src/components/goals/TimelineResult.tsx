"use client";

import { useMemo } from "react";
import { useFinance } from "@/context/FinanceContext";
import { useConsequenceEngine } from "@/hooks/useConsequenceEngine";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

function formatMonthYear(d: Date) {
  return d.toLocaleString(undefined, { month: "short", year: "numeric" });
}

export function TimelineResult({
  delaysByGoalId,
}: {
  delaysByGoalId?: Record<string, number>;
}) {
  const { state } = useFinance();
  const engine = useConsequenceEngine(state);

  const bufferLine = useMemo(() => {
    if (engine.bufferIsFull) return "Safety Buffer is full. Surplus now flows to goals.";
    if (engine.bufferTarget === 0) return "No Safety Buffer target set.";
    if (engine.bufferMonthsToFill == null) return "Safety Buffer cannot be filled with current surplus.";
    return `Safety Buffer will be filled in ~${engine.bufferMonthsToFill} month(s).`;
  }, [engine.bufferIsFull, engine.bufferTarget, engine.bufferMonthsToFill]);

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Timeline</CardTitle>
        <p className="text-sm text-zinc-600">{bufferLine}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {engine.warnings.length > 0 ? (
          <div className="rounded-lg border bg-amber-50 p-3">
            <p className="text-sm font-semibold text-amber-900">Notes</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
              {engine.warnings.map((w) => (
                <li key={w.code}>{w.message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <Separator />

        {state.goals.length === 0 ? (
          <p className="text-sm text-zinc-600">
            Add a goal to see: “Based on your inputs, Goal X will be achieved in Month/Year.”
          </p>
        ) : engine.timelines.length === 0 ? (
          <p className="text-sm text-zinc-600">
            Goals will start being funded once the Safety Buffer is full.
          </p>
        ) : (
          <div className="space-y-2">
            {engine.timelines.map((t) => {
              const delay = delaysByGoalId?.[t.goalId];
              return (
                <div
                  key={t.goalId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-900">
                      Based on your inputs, Goal {t.goalName} will be achieved in{" "}
                      {formatMonthYear(t.achievableDate)}.
                    </p>
                    <p className="text-xs text-zinc-600">{t.monthsToAchieve} month(s) from now</p>
                  </div>
                  {typeof delay === "number" && delay > 0 ? (
                    <Badge variant="secondary">Delays others by {delay} month(s)</Badge>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

