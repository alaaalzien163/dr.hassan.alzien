import { Card, CardContent } from "@/presentation/components/ui/card";

/**
 * Layout-stable placeholder shown while the dashboard streams in. It contains
 * no numbers and no text, so it can never be mistaken for real data.
 */
export function DashboardSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-56 max-w-full animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-100" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 7 }, (_, index) => (
          <Card key={index}>
            <CardContent className="space-y-4 p-5">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
              <div className="h-7 w-20 animate-pulse rounded bg-slate-100" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {Array.from({ length: 2 }, (_, index) => (
          <Card className="h-80" key={index}>
            <CardContent className="space-y-4 p-6">
              <div className="h-5 w-40 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-56 animate-pulse rounded bg-slate-100" />
              <div className="mt-6 space-y-3">
                {Array.from({ length: 4 }, (_, row) => (
                  <div
                    className="h-12 animate-pulse rounded-xl bg-slate-100"
                    key={row}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Card className="h-72" key={index}>
            <CardContent className="space-y-4 p-6">
              <div className="h-5 w-36 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-52 animate-pulse rounded bg-slate-100" />
              <div className="mt-6 space-y-3">
                {Array.from({ length: 3 }, (_, row) => (
                  <div
                    className="h-12 animate-pulse rounded-xl bg-slate-100"
                    key={row}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
