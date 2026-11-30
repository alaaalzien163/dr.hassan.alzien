"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

export interface PatientHistoryTab {
  readonly id: string;
  readonly label: string;
  readonly content: ReactNode;
  readonly count?: number;
}

export function PatientHistoryTabs({
  tabs,
}: {
  tabs: readonly PatientHistoryTab[];
}) {
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? "");
  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

  return (
    <div>
      <div
        aria-label={tabs.map((tab) => tab.label).join(", ")}
        className="flex flex-wrap gap-1 border-b border-slate-200"
        role="tablist"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === active?.id;

          return (
            <button
              aria-controls={`panel-${tab.id}`}
              aria-selected={isActive}
              className={cn(
                "-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition",
                isActive
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700",
              )}
              id={`tab-${tab.id}`}
              key={tab.id}
              onClick={() => setActiveId(tab.id)}
              role="tab"
              type="button"
            >
              {tab.label}
              {typeof tab.count === "number" ? (
                <span className="ms-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {active ? (
        <div
          aria-labelledby={`tab-${active.id}`}
          className="pt-5"
          id={`panel-${active.id}`}
          role="tabpanel"
        >
          {active.content}
        </div>
      ) : null}
    </div>
  );
}
