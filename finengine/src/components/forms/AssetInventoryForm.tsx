"use client";

import { useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function toNumber(value: string) {
  const cleaned = value.replace(/[^\d.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function AssetInventoryForm() {
  const { state, addAsset, removeAsset } = useFinance();

  const [type, setType] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [age, setAge] = useState("");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-zinc-900">Assets</p>
        <Badge variant="secondary">{state.assets.length}</Badge>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="assetType">Type</Label>
          <Input
            id="assetType"
            value={type}
            onChange={(e) => setType(e.target.value)}
            placeholder="Equity / Gold / Real estate"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="assetValue">Current value</Label>
          <Input
            id="assetValue"
            inputMode="numeric"
            value={currentValue}
            onChange={(e) => setCurrentValue(e.target.value)}
            placeholder="500000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="assetAge">Age (years)</Label>
          <Input
            id="assetAge"
            inputMode="numeric"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="2"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            const v = toNumber(currentValue);
            const a = toNumber(age);
            if (!type.trim() || v <= 0) return;
            addAsset({ type: type.trim(), currentValue: v, age: a });
            setType("");
            setCurrentValue("");
            setAge("");
          }}
        >
          Add asset
        </Button>
      </div>

      {state.assets.length > 0 ? (
        <div className="rounded-lg border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className="text-right">Age</TableHead>
                <TableHead className="text-right"> </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.assets.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.type}</TableCell>
                  <TableCell className="text-right">{a.currentValue}</TableCell>
                  <TableCell className="text-right">{a.age}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-zinc-700"
                      onClick={() => removeAsset(a.id)}
                    >
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="text-sm text-zinc-600">No assets added (optional).</p>
      )}
    </div>
  );
}

