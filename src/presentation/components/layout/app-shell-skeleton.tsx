export function AppShellSkeleton() {
  return (
    <div aria-hidden="true" className="min-h-dvh animate-pulse">
      <div className="fixed inset-y-0 start-0 hidden w-72 border-e border-slate-200 bg-white p-5 lg:block">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-slate-200" />
          <div className="space-y-2">
            <div className="h-3 w-32 rounded bg-slate-200" />
            <div className="h-2.5 w-24 rounded bg-slate-100" />
          </div>
        </div>
        <div className="mt-10 space-y-3">
          <div className="h-10 rounded-xl bg-slate-100" />
          <div className="h-10 rounded-xl bg-slate-100" />
          <div className="h-10 rounded-xl bg-slate-100" />
        </div>
      </div>

      <div className="lg:ps-72">
        <div className="h-16 border-b border-slate-200 bg-white" />
        <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
          <div className="h-8 w-48 rounded-lg bg-slate-200" />
          <div className="h-40 rounded-2xl bg-slate-200/70" />
          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <div className="h-72 rounded-2xl bg-slate-200/70" />
            <div className="h-72 rounded-2xl bg-slate-200/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
