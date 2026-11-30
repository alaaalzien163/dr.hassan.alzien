import type { ComponentPropsWithRef } from "react";

import { cn } from "@/lib/cn";

export interface InputProps extends ComponentPropsWithRef<"input"> {
  invalid?: boolean;
}

export function Input({ className, invalid = false, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(
        "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400",
        "focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10",
        "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500",
        invalid &&
          "border-rose-300 focus:border-rose-500 focus:ring-rose-500/10",
        className,
      )}
      {...props}
    />
  );
}
