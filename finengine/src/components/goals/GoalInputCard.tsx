"use client";

import { useMemo, useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import type { GoalPriority, GoalType } from "@/types/finance";
import { computeDelayImpact } from "@/hooks/useConsequenceEngine";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function toNumber(value: string) {
  const cleaned = value.replace(/[^\d.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  CONSUMPTION: "Consumption (cash surplus only)",
  LIFE_EVENT: "Life Event (can liquidate assets)",
  REGIME_CHANGE: "Regime Change (adds EMI impact)",
};

export function GoalInputCard() {
  const { state, addGoal } = useFinance();

  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [priority, setPriority] = useState<GoalPriority>("Medium");
  const [type, setType] = useState<GoalType>("CONSUMPTION");
  const [emiImpact, setEmiImpact] = useState("");

  const canSubmit = useMemo(() => {
    const c = toNumber(cost);
    if (!name.trim() || c <= 0) return false;
    if (type === "REGIME_CHANGE" && toNumber(emiImpact) < 0) return false;
    return true;
  }, [name, cost, type, emiImpact]);

  const impactPreview = useMemo(() => {
    if (!canSubmit) return null;
    if (state.goals.length === 0) return null;

    const candidateGoal = {
      id: "__candidate__",
      name: name.trim(),
      cost: toNumber(cost),
      priority,
      type,
      emiImpact: type === "REGIME_CHANGE" ? toNumber(emiImpact) : undefined,
    } as const;

    return computeDelayImpact(state, candidateGoal);
  }, [canSubmit, state, name, cost, priority, type, emiImpact]);

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Add a goal</CardTitle>
        <p className="text-sm text-zinc-600">
          Test purchases and see how they shift your timeline.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="goalName">Name</Label>
            <Input
              id="goalName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Vacation"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="goalCost">Cost</Label>
            <Input
              id="goalCost"
              inputMode="numeric"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="250000"
            />
          </div>

          <div className="space-y-2">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as GoalPriority)}>
              <SelectTrigger>
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as GoalType)}>
              <SelectTrigger>
                <SelectValue placeholder="Select goal type" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(GOAL_TYPE_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {type === "REGIME_CHANGE" ? (
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="emiImpact">Added monthly EMI impact (optional)</Label>
              <Input
                id="emiImpact"
                inputMode="numeric"
                value={emiImpact}
                onChange={(e) => setEmiImpact(e.target.value)}
                placeholder="30000"
              />
            </div>
          ) : null}
        </div>

        {impactPreview ? (
          <div className="rounded-lg border bg-zinc-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-zinc-900">Feasibility check</p>
              {impactPreview.candidateTimeline ? (
                <Badge variant="secondary">
                  Achievable in {impactPreview.candidateTimeline.monthsToAchieve} month(s)
                </Badge>
              ) : (
                <Badge variant="secondary">Achievability pending</Badge>
              )}
            </div>

            <div className="mt-2 space-y-1 text-sm text-zinc-700">
              {Object.entries(impactPreview.delaysByGoalId)
                .filter(([, delay]) => delay > 0)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([goalId, delay]) => {
                  const goalName = state.goals.find((g) => g.id === goalId)?.name ?? "a goal";
                  return (
                    <p key={goalId}>
                      Buying this delays {goalName} by <span className="font-semibold">{delay}</span>{" "}
                      month(s).
                    </p>
                  );
                })}

              {Object.values(impactPreview.delaysByGoalId).every((d) => d === 0) ? (
                <p>No delays detected for existing goals (with current assumptions).</p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              const c = toNumber(cost);
              if (!name.trim() || c <= 0) return;

              addGoal({
                name: name.trim(),
                cost: c,
                priority,
                type,
                emiImpact: type === "REGIME_CHANGE" ? toNumber(emiImpact) : undefined,
              });

              setName("");
              setCost("");
              setPriority("Medium");
              setType("CONSUMPTION");
              setEmiImpact("");
            }}
          >
            Add goal
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

