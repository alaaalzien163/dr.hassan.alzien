"use client";

import { useMemo } from "react";

import { Input } from "@/presentation/components/ui/input";

type IntlWithSupportedValues = typeof Intl & {
  supportedValuesOf?: (key: "timeZone") => string[];
};

function readSupportedTimeZones(): string[] {
  const supportedValuesOf = (Intl as IntlWithSupportedValues).supportedValuesOf;
  const zones =
    typeof supportedValuesOf === "function"
      ? supportedValuesOf.call(Intl, "timeZone")
      : [];

  return zones.includes("UTC") ? zones : ["UTC", ...zones];
}

export interface TimezoneComboboxProps {
  id: string;
  name: string;
  defaultValue: string;
  placeholder: string;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * Native searchable input: the browser filters the datalist as the dentist
 * types. The list comes from the runtime's IANA database, never a hardcoded
 * country/timezone guess.
 */
export function TimezoneCombobox({
  id,
  name,
  defaultValue,
  placeholder,
  invalid = false,
  describedBy,
}: TimezoneComboboxProps) {
  const zones = useMemo(() => readSupportedTimeZones(), []);
  const listId = `${id}-timezones`;

  return (
    <>
      <Input
        aria-describedby={describedBy}
        autoComplete="off"
        defaultValue={defaultValue}
        dir="ltr"
        id={id}
        invalid={invalid}
        list={listId}
        name={name}
        placeholder={placeholder}
        spellCheck={false}
      />
      <datalist id={listId}>
        {zones.map((zone) => (
          <option key={zone} value={zone} />
        ))}
      </datalist>
    </>
  );
}
