"use client";

import { useMemo } from "react";
import { useFinance } from "@/context/FinanceContext";
import { useConsequenceEngine } from "@/hooks/useConsequenceEngine";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";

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
  const { state, updateField } = useFinance();
  const engine = useConsequenceEngine(state);

  const bufferTone =
    engine.bufferIsFull || engine.bufferTarget === 0 ? "text-emerald-600" : "text-zinc-900";

  const formatted = useMemo(() => {
    const fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
    return {
      bufferTarget: fmt.format(engine.bufferTarget),
      bufferDeficit: fmt.format(engine.bufferDeficit),
    };
  }, [engine.bufferTarget, engine.bufferDeficit]);

  const incomePct = decimalToPct(state.income_growth);
  const expensePct = decimalToPct(state.expense_growth);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-700">Safety Buffer Target</p>
            <p className={`text-2xl font-semibold tracking-tight ${bufferTone}`}>
              {formatted.bufferTarget}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-zinc-700">Buffer Deficit</p>
            <p className="text-lg font-semibold text-zinc-900">{formatted.bufferDeficit}</p>
            <div className="mt-1 flex justify-end">
              <Badge variant={engine.bufferIsFull ? "default" : "secondary"}>
                {engine.bufferIsFull ? "Buffer full" : "Filling buffer"}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6">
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
                onChange={(e) => updateField("income_growth", pctToDecimal(toNumber(e.target.value)))}
              />
            </div>
          </div>
          <Slider
            value={[incomePct]}
            min={0}
            max={20}
            step={0.5}
            onValueChange={(v) => updateField("income_growth", pctToDecimal(v[0] ?? 0))}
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
            onValueChange={(v) => updateField("expense_growth", pctToDecimal(v[0] ?? 0))}
          />
        </div>

        <div className="grid gap-2 md:max-w-sm">
          <Label htmlFor="bufferMonths">Safety Net Target (months)</Label>
          <Input
            id="bufferMonths"
            inputMode="numeric"
            value={String(state.buffer_target_months)}
            onChange={(e) => updateField("buffer_target_months", Math.max(0, toNumber(e.target.value)))}
          />
        </div>
      </div>
    </div>
  );
}

