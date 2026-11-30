import { cn } from "@/lib/cn";

export function ToothIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 2.9c-1.5 0-2.2.7-3.5.7S6.5 2.9 5.2 3.7C3.5 4.7 3 6.7 3.4 8.9c.3 1.6.7 2.8 1.2 4.6.5 1.9.7 4.4 1.6 5.7.8 1.1 2 1 2.4-.4.4-1.3.6-3 1.2-4.2.3-.6.7-.9 1.2-.9s.9.3 1.2.9c.6 1.2.8 2.9 1.2 4.2.4 1.4 1.6 1.5 2.4.4.9-1.3 1.1-3.8 1.6-5.7.5-1.8.9-3 1.2-4.6.4-2.2-.1-4.2-1.8-5.2C17.5 2.9 16.8 3.6 15.5 3.6s-2-.7-3.5-.7Z" />
    </svg>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm",
        className,
      )}
    >
      <ToothIcon className="size-6" />
    </span>
  );
}
