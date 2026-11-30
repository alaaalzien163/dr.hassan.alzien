import Image from "next/image";

import { cn } from "@/lib/cn";

import { patientInitials } from "../lib/format";

export function PatientAvatar({
  fullName,
  photoUrl,
  alt,
  size = "md",
}: {
  fullName: string;
  photoUrl: string | null;
  alt: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClasses = {
    sm: "size-10 text-sm",
    md: "size-14 text-base",
    lg: "size-24 text-2xl",
  } as const;

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 font-bold text-slate-500",
        sizeClasses[size],
      )}
    >
      {photoUrl ? (
        <Image
          alt={alt}
          className="size-full object-cover"
          height={96}
          src={photoUrl}
          unoptimized
          width={96}
        />
      ) : (
        <span aria-hidden="true">{patientInitials(fullName)}</span>
      )}
    </div>
  );
}
