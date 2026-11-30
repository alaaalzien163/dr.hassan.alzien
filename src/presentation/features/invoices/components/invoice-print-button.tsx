"use client";

import { Printer } from "lucide-react";

import { Button } from "@/presentation/components/ui/button";

export function InvoicePrintButton({ label }: { label: string }) {
  return (
    <Button onClick={() => window.print()} type="button">
      <Printer aria-hidden="true" className="size-4" />
      {label}
    </Button>
  );
}
