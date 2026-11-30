import { Stethoscope } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/presentation/components/ui/button";

export function ServicesEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Stethoscope aria-hidden="true" className="size-7" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
      {action ? (
        <Link
          className={`${buttonClasses({ variant: "primary", size: "md" })} mt-5`}
          href={action.href}
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
