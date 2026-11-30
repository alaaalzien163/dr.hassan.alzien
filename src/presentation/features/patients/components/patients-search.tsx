"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";

import { Input } from "@/presentation/components/ui/input";

const SEARCH_DEBOUNCE_MS = 400;

export function PatientsSearch({ initialValue }: { initialValue: string }) {
  const t = useTranslations("Patients");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialValue);
  const [isPending, startTransition] = useTransition();
  // Tracks the term that is already reflected in the URL so mounting or
  // paginating never resets the page without the user changing the search.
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

      // A new search always restarts from the first page.
      params.delete("page");

      const query = params.toString();
      const href = query ? `${pathname}?${query}` : pathname;

      startTransition(() => {
        router.replace(href, { scroll: false });
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [value, pathname, router, searchParams]);

  return (
    <div aria-busy={isPending || undefined} className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-slate-400"
      />
      <Input
        aria-label={t("filters.searchLabel")}
        className="ps-9 pe-9"
        onChange={(event) => setValue(event.target.value)}
        placeholder={t("filters.searchPlaceholder")}
        type="search"
        value={value}
      />
      {value ? (
        <button
          aria-label={t("filters.clearSearch")}
          className="absolute inset-y-0 end-2 my-auto flex size-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          onClick={() => setValue("")}
          type="button"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
