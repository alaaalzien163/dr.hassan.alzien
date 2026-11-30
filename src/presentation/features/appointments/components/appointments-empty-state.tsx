import { CalendarX } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/presentation/components/ui/button";

export function AppointmentsEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <CalendarX aria-hidden="true" className="size-6" />
      </span>
      <h2 className="mt-4 text-base font-bold text-slate-900">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action ? (
        <Link
          className={buttonClasses({
            variant: "primary",
            size: "md",
            className: "mt-5",
          })}
          href={action.href}
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
