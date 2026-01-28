"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FinancialBaselineForm } from "@/components/forms/FinancialBaselineForm";
import { FutureProjectionsForm } from "@/components/forms/FutureProjectionsForm";
import { AssetInventoryForm } from "@/components/forms/AssetInventoryForm";

export function DigitalTwinPanel() {
  return (
    <Card className="h-full">
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Digital Twin Setup</CardTitle>
        <p className="text-sm text-zinc-600">
          Calibrate your financial baseline and projections.
        </p>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible defaultValue="baseline" className="w-full">
          <AccordionItem value="baseline">
            <AccordionTrigger>Financial Baseline</AccordionTrigger>
            <AccordionContent>
              <FinancialBaselineForm />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="projections">
            <AccordionTrigger>Future Projections</AccordionTrigger>
            <AccordionContent>
              <FutureProjectionsForm />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="assets">
            <AccordionTrigger>Asset Inventory (Optional)</AccordionTrigger>
            <AccordionContent>
              <AssetInventoryForm />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

