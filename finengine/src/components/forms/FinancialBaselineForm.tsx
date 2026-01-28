"use client";

import { useMemo, useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import { useConsequenceEngine } from "@/hooks/useConsequenceEngine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

function toNumber(value: string) {
  const cleaned = value.replace(/[^\d.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function FinancialBaselineForm() {
  const { state, updateField, addLoan, removeLoan } = useFinance();
  const engine = useConsequenceEngine(state);

  const [loanName, setLoanName] = useState("");
  const [loanEmi, setLoanEmi] = useState("");
  const [loanTenure, setLoanTenure] = useState("240"); // Default 20 years

  // Calculate surplus locally (income - expenses - total EMI)
  const totalLoanEmi = useMemo(() => {
    return state.loans.reduce((sum, l) => sum + l.emi, 0);
  }, [state.loans]);

  const trueSurplus = state.income - state.expenses - totalLoanEmi;
  const surplusTone = trueSurplus >= 0 ? "text-emerald-600" : "text-rose-600";

  const formatted = useMemo(() => {
    const fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
    return {
      surplus: fmt.format(trueSurplus),
      emi: fmt.format(totalLoanEmi),
    };
  }, [trueSurplus, totalLoanEmi]);

  // Retirement safety indicator
  const retirementStatus = engine.is_retirement_safe;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-700">
              True Surplus (monthly)
            </p>
            <p
              className={`text-2xl font-semibold tracking-tight ${surplusTone}`}
            >
              {formatted.surplus}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-zinc-700">Total Loan EMIs</p>
            <p className="text-lg font-semibold text-zinc-900">
              {formatted.emi}
            </p>
            <div className="mt-1 flex justify-end">
              <Badge variant={retirementStatus ? "default" : "secondary"}>
                {retirementStatus ? "Retirement Safe" : "Retirement at Risk"}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="cash">Current Cash (C0)</Label>
          <Input
            id="cash"
            inputMode="numeric"
            value={String(state.cash)}
            onChange={(e) => updateField("cash", toNumber(e.target.value))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="income">Monthly Income (I0)</Label>
          <Input
            id="income"
            inputMode="numeric"
            value={String(state.income)}
            onChange={(e) => updateField("income", toNumber(e.target.value))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expenses">Fixed Expenses (E0)</Label>
          <Input
            id="expenses"
            inputMode="numeric"
            value={String(state.expenses)}
            onChange={(e) => updateField("expenses", toNumber(e.target.value))}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-zinc-900">Existing Loans</h4>
          <Badge variant="secondary">{state.loans.length}</Badge>
        </div>
        <Separator />

        <div className="grid gap-3 md:grid-cols-4">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="loanName">Loan name</Label>
            <Input
              id="loanName"
              value={loanName}
              onChange={(e) => setLoanName(e.target.value)}
              placeholder="Car loan"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="loanEmi">Monthly EMI</Label>
            <Input
              id="loanEmi"
              inputMode="numeric"
              value={loanEmi}
              onChange={(e) => setLoanEmi(e.target.value)}
              placeholder="15000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="loanTenure">Tenure (months)</Label>
            <Input
              id="loanTenure"
              inputMode="numeric"
              value={loanTenure}
              onChange={(e) => setLoanTenure(e.target.value)}
              placeholder="240"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              const emi = toNumber(loanEmi);
              const tenure = toNumber(loanTenure);
              if (!loanName.trim() || emi <= 0) return;
              addLoan({
                name: loanName.trim(),
                emi,
                remaining_tenure_months: tenure > 0 ? tenure : 240,
              });
              setLoanName("");
              setLoanEmi("");
              setLoanTenure("240");
            }}
          >
            Add loan
          </Button>
        </div>

        {state.loans.length > 0 ? (
          <div className="space-y-2">
            {state.loans.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between rounded-lg border bg-white px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {l.name}
                  </p>
                  <p className="text-xs text-zinc-600">
                    EMI: {l.emi} | Tenure: {l.remaining_tenure_months} mo
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-zinc-700"
                  onClick={() => removeLoan(l.id)}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-600">No loans added.</p>
        )}
      </div>
    </div>
  );
}
