import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Label } from "./label";

export interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function Field({
  id,
  label,
  error,
  hint,
  children,
  className,
}: FieldProps) {
  const descriptionId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {hint ? (
          <span className="text-xs text-slate-400" id={descriptionId}>
            {hint}
          </span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p className="text-xs font-medium text-rose-600" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
