"use client";

import { useMemo, useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import type { GoalPriority, GoalType, InflationCategory, Goal } from "@/types/finance";
import { solveGoalFeasibility } from "@/lib/solvers";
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

const INFLATION_CATEGORY_LABELS: Record<InflationCategory, string> = {
  GENERIC: "Generic (6%)",
  EDUCATION: "Education (10%)",
  REAL_ESTATE: "Real Estate (6%)",
};

export function GoalInputCard() {
  const { state, addGoal } = useFinance();

  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [targetMonth, setTargetMonth] = useState("12"); // Default 1 year
  const [priority, setPriority] = useState<GoalPriority>("Medium");
  const [type, setType] = useState<GoalType>("CONSUMPTION");
  const [inflationCategory, setInflationCategory] = useState<InflationCategory>("GENERIC");
  const [fundingLoan, setFundingLoan] = useState("0");
  const [emiImpact, setEmiImpact] = useState("");

  const canSubmit = useMemo(() => {
    const c = toNumber(cost);
    const t = toNumber(targetMonth);
    if (!name.trim() || c <= 0 || t <= 0) return false;
    if (type === "REGIME_CHANGE" && toNumber(emiImpact) < 0) return false;
    return true;
  }, [name, cost, targetMonth, type, emiImpact]);

  // Build candidate goal for feasibility check
  const candidateGoal: Goal | null = useMemo(() => {
    if (!canSubmit) return null;
    return {
      id: "__candidate__",
      name: name.trim(),
      cost: toNumber(cost),
      target_month: toNumber(targetMonth),
      priority,
      type,
      inflation_category: inflationCategory,
      funding_loan_amount: toNumber(fundingLoan),
      funding_asset_ids: [], // TODO: Add asset selection UI
      emiImpact: type === "REGIME_CHANGE" ? toNumber(emiImpact) : undefined,
    };
  }, [canSubmit, name, cost, targetMonth, priority, type, inflationCategory, fundingLoan, emiImpact]);

  // Run feasibility solver
  const feasibilityReport = useMemo(() => {
    if (!candidateGoal) return null;
    return solveGoalFeasibility(state, candidateGoal);
  }, [candidateGoal, state]);

  const formatCurrency = (n: number) =>
    new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Add a goal</CardTitle>
        <p className="text-sm text-zinc-600">
          Test purchases and see how they affect your retirement.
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
            <Label htmlFor="goalCost">Cost (Present Value)</Label>
            <Input
              id="goalCost"
              inputMode="numeric"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="250000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetMonth">Target (months from now)</Label>
            <Input
              id="targetMonth"
              inputMode="numeric"
              value={targetMonth}
              onChange={(e) => setTargetMonth(e.target.value)}
              placeholder="12"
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

          <div className="space-y-2">
            <Label>Inflation Category</Label>
            <Select
              value={inflationCategory}
              onValueChange={(v) => setInflationCategory(v as InflationCategory)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(INFLATION_CATEGORY_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>
                    {label}
                  </SelectItem>
                ))}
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

          <div className="space-y-2">
            <Label htmlFor="fundingLoan">Loan Amount (y)</Label>
            <Input
              id="fundingLoan"
              inputMode="numeric"
              value={fundingLoan}
              onChange={(e) => setFundingLoan(e.target.value)}
              placeholder="0"
            />
            <p className="text-xs text-zinc-600">Debt to take for this goal</p>
          </div>

          {type === "REGIME_CHANGE" ? (
            <div className="space-y-2">
              <Label htmlFor="emiImpact">New EMI (after goal)</Label>
              <Input
                id="emiImpact"
                inputMode="numeric"
                value={emiImpact}
                onChange={(e) => setEmiImpact(e.target.value)}
                placeholder="30000"
              />
              <p className="text-xs text-zinc-600">Monthly EMI added after achieving goal</p>
            </div>
          ) : null}
        </div>

        {/* Feasibility Report */}
        {feasibilityReport ? (
          <div className="rounded-lg border bg-zinc-50 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-zinc-900">Feasibility Check</p>
              <Badge
                variant={
                  feasibilityReport.status === "FEASIBLE"
                    ? "default"
                    : feasibilityReport.status === "RETIREMENT_RISK"
                    ? "secondary"
                    : "outline"
                }
              >
                {feasibilityReport.status === "FEASIBLE"
                  ? "Feasible"
                  : feasibilityReport.status === "RETIREMENT_RISK"
                  ? "Retirement at Risk"
                  : "Impossible"}
              </Badge>
            </div>

            <div className="text-sm text-zinc-700 space-y-1">
              <p>
                <span className="font-medium">Future Cost:</span>{" "}
                {formatCurrency(feasibilityReport.future_cost)}
              </p>
              <p>
                <span className="font-medium">Required Savings (x):</span>{" "}
                {formatCurrency(feasibilityReport.required_savings)}
              </p>
              <p>
                <span className="font-medium">Available Cash:</span>{" "}
                {formatCurrency(feasibilityReport.available_cash_at_goal)}
              </p>
              {feasibilityReport.deficit_amount !== null && (
                <p className="text-rose-600">
                  <span className="font-medium">Deficit:</span>{" "}
                  {formatCurrency(feasibilityReport.deficit_amount)}
                </p>
              )}
              {feasibilityReport.bankruptcy_age !== null && (
                <p className="text-rose-600">
                  <span className="font-medium">Bankruptcy Age:</span>{" "}
                  {feasibilityReport.bankruptcy_age.toFixed(1)}
                </p>
              )}
            </div>

            {/* Suggestions */}
            {feasibilityReport.suggestions.length > 0 ? (
              <div className="border-t pt-2 mt-2">
                <p className="text-xs font-semibold text-zinc-700 mb-1">Suggestions:</p>
                <ul className="text-xs text-zinc-600 space-y-1">
                  {feasibilityReport.suggestions.map((s, i) => (
                    <li key={i}>
                      <Badge variant="outline" className="mr-1 text-xs">
                        {s.type}
                      </Badge>
                      {s.description}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              const c = toNumber(cost);
              const t = toNumber(targetMonth);
              if (!name.trim() || c <= 0 || t <= 0) return;

              addGoal({
                name: name.trim(),
                cost: c,
                target_month: t,
                priority,
                type,
                inflation_category: inflationCategory,
                funding_loan_amount: toNumber(fundingLoan),
                funding_asset_ids: [],
                emiImpact: type === "REGIME_CHANGE" ? toNumber(emiImpact) : undefined,
              });

              // Reset form
              setName("");
              setCost("");
              setTargetMonth("12");
              setPriority("Medium");
              setType("CONSUMPTION");
              setInflationCategory("GENERIC");
              setFundingLoan("0");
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
