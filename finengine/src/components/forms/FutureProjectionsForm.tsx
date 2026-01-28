"use client";

import { useMemo } from "react";
import { useFinance } from "@/context/FinanceContext";
import { useConsequenceEngine } from "@/hooks/useConsequenceEngine";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

function toNumber(value: string) {
  const cleaned = value.replace(/[^\d.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function pctToDecimal(pct: number) {
  return pct / 100;
}

function decimalToPct(dec: number) {
  return Math.round(dec * 1000) / 10; // 1 decimal place
}

export function FutureProjectionsForm() {
  const { state, updateField, updateLifeEvents, updateInflation } = useFinance();
  const engine = useConsequenceEngine(state);

  const lifeEvents = state.life_events;
  const inflation = state.inflation;

  // Retirement status
  const yearsToRetirement = lifeEvents.retirement_age - lifeEvents.current_age;
  const retirementYears = lifeEvents.life_expectancy - lifeEvents.retirement_age;

  const formatted = useMemo(() => {
    const fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
    return {
      timelineMonths: engine.timeline_months,
      bankruptcyAge: engine.bankruptcy_age
        ? fmt.format(engine.bankruptcy_age)
        : null,
    };
  }, [engine.timeline_months, engine.bankruptcy_age]);

  const incomePct = decimalToPct(state.income_growth);
  const expensePct = decimalToPct(state.expense_growth);

  // Inflation percentages
  const genericPct = decimalToPct(inflation.generic);
  const educationPct = decimalToPct(inflation.education);
  const realEstatePct = decimalToPct(inflation.real_estate);

  return (
    <div className="space-y-6">
      {/* Lifecycle Summary */}
      <div className="rounded-lg border bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-700">Simulation Horizon</p>
            <p className="text-2xl font-semibold tracking-tight text-zinc-900">
              {Math.round(formatted.timelineMonths / 12)} years
            </p>
            <p className="text-xs text-zinc-600">
              Age {lifeEvents.current_age} to {lifeEvents.life_expectancy}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-zinc-700">Retirement Status</p>
            <div className="mt-1 flex justify-end">
              <Badge variant={engine.is_retirement_safe ? "default" : "secondary"}>
                {engine.is_retirement_safe ? "Safe" : "At Risk"}
              </Badge>
            </div>
            {formatted.bankruptcyAge && (
              <p className="mt-1 text-xs text-rose-600">
                Bankruptcy at age {formatted.bankruptcyAge}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Life Events */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-zinc-900">Life Events</h4>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="currentAge">Current Age</Label>
            <Input
              id="currentAge"
              inputMode="numeric"
              value={String(lifeEvents.current_age)}
              onChange={(e) =>
                updateLifeEvents({ current_age: Math.max(18, toNumber(e.target.value)) })
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="retirementAge">Retirement Age</Label>
            <Input
              id="retirementAge"
              inputMode="numeric"
              value={String(lifeEvents.retirement_age)}
              onChange={(e) =>
                updateLifeEvents({ retirement_age: Math.max(lifeEvents.current_age + 1, toNumber(e.target.value)) })
              }
            />
            <p className="text-xs text-zinc-600">{yearsToRetirement} years to retirement</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="lifeExpectancy">Life Expectancy</Label>
            <Input
              id="lifeExpectancy"
              inputMode="numeric"
              value={String(lifeEvents.life_expectancy)}
              onChange={(e) =>
                updateLifeEvents({ life_expectancy: Math.max(lifeEvents.retirement_age + 1, toNumber(e.target.value)) })
              }
            />
            <p className="text-xs text-zinc-600">{retirementYears} years in retirement</p>
          </div>
        </div>
      </div>

      <Separator />

      {/* Income/Expense Growth */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-zinc-900">Growth Rates</h4>

        <div className="grid gap-3">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <Label>Annual Income Growth %</Label>
              <p className="text-xs text-zinc-600">Default 8%</p>
            </div>
            <div className="w-[120px]">
              <Input
                inputMode="decimal"
                value={String(incomePct)}
                onChange={(e) =>
                  updateField("income_growth", pctToDecimal(toNumber(e.target.value)))
                }
              />
            </div>
          </div>
          <Slider
            value={[incomePct]}
            min={0}
            max={20}
            step={0.5}
            onValueChange={(v) =>
              updateField("income_growth", pctToDecimal(v[0] ?? 0))
            }
          />
        </div>

        <div className="grid gap-3">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <Label>Lifestyle Cost Rise %</Label>
              <p className="text-xs text-zinc-600">Default 8%</p>
            </div>
            <div className="w-[120px]">
              <Input
                inputMode="decimal"
                value={String(expensePct)}
                onChange={(e) =>
                  updateField("expense_growth", pctToDecimal(toNumber(e.target.value)))
                }
              />
            </div>
          </div>
          <Slider
            value={[expensePct]}
            min={0}
            max={20}
            step={0.5}
            onValueChange={(v) =>
              updateField("expense_growth", pctToDecimal(v[0] ?? 0))
            }
          />
        </div>
      </div>

      <Separator />

      {/* Inflation Settings */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-zinc-900">Inflation Rates (by category)</h4>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="inflationGeneric">Generic %</Label>
            <Input
              id="inflationGeneric"
              inputMode="decimal"
              value={String(genericPct)}
              onChange={(e) =>
                updateInflation({ generic: pctToDecimal(toNumber(e.target.value)) })
              }
            />
            <p className="text-xs text-zinc-600">Default 6%</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="inflationEducation">Education %</Label>
            <Input
              id="inflationEducation"
              inputMode="decimal"
              value={String(educationPct)}
              onChange={(e) =>
                updateInflation({ education: pctToDecimal(toNumber(e.target.value)) })
              }
            />
            <p className="text-xs text-zinc-600">Default 10%</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="inflationRealEstate">Real Estate %</Label>
            <Input
              id="inflationRealEstate"
              inputMode="decimal"
              value={String(realEstatePct)}
              onChange={(e) =>
                updateInflation({ real_estate: pctToDecimal(toNumber(e.target.value)) })
              }
            />
            <p className="text-xs text-zinc-600">Default 6%</p>
          </div>
        </div>
      </div>
    </div>
  );
}
