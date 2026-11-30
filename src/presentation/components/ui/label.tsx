import type { ComponentPropsWithRef } from "react";

import { cn } from "@/lib/cn";

export function Label({
  className,
  ...props
}: ComponentPropsWithRef<"label">) {
  return (
    <label
      className={cn("text-sm font-semibold text-slate-700", className)}
      {...props}
    />
  );
}
