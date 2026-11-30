"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";

import { Input } from "@/presentation/components/ui/input";

const SEARCH_DEBOUNCE_MS = 400;

export function InvoicesSearch({ initialValue }: { initialValue: string }) {
  const t = useTranslations("Invoices");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialValue);
  const [isPending, startTransition] = useTransition();
  const lastNavigatedValue = useRef(initialValue.trim());

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = value.trim();

      if (trimmed === lastNavigatedValue.current) {
        return;
      }

      lastNavigatedValue.current = trimmed;

      const params = new URLSearchParams(searchParams.toString());

      if (trimmed) {
        params.set("q", trimmed);
      } else {
        params.delete("q");
      }

      params.delete("page");

      const query = params.toString();

      startTransition(() => {
        router.replace(query ? `${pathname}?${query}` : pathname, {
          scroll: false,
        });
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [value, pathname, router, searchParams]);

  return (
    <div className="relative w-full sm:max-w-md">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
      />
      <Input
        aria-label={t("filters.searchLabel")}
        className="ps-10 pe-10"
        disabled={isPending}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t("filters.searchPlaceholder")}
        type="search"
        value={value}
      />
      {value ? (
        <button
          aria-label={t("filters.clearSearch")}
          className="absolute end-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          onClick={() => setValue("")}
          type="button"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
