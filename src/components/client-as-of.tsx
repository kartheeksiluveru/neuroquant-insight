import { useEffect, useState } from "react";

export function ClientAsOf({ value }: { value?: string | undefined }) {
  const [formatted, setFormatted] = useState("");
  useEffect(() => {
    if (value && Number.isFinite(Date.parse(value))) {
      setFormatted(new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "medium" }).format(new Date(value)));
    }
  }, [value]);
  return <small suppressHydrationWarning>{formatted ? `As of ${formatted}` : "As of —"}</small>;
}
