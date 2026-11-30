import { Card } from "@/presentation/components/ui/card";

/** Layout-stable placeholder with no service data. */
export function ServicesSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-11 w-32 animate-pulse rounded-xl bg-slate-100" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-11 w-full animate-pulse rounded-xl bg-slate-100 sm:max-w-sm" />
        <div className="h-10 w-56 animate-pulse rounded-xl bg-slate-100" />
      </div>

      <Card className="overflow-hidden">
        <div className="space-y-3 p-4">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="flex items-center gap-3" key={index}>
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
              <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
