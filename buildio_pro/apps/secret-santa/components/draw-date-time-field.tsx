import { Calendar } from "@workspace/ui/components/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";

import { localInputValue } from "@/lib/form-validation";

export function DrawDateTimeField({
  value,
  onChange,
  disabled,
  errorId,
  container,
}: Readonly<{
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  errorId?: string;
  container: HTMLElement | null;
}>) {
  const date = value ? new Date(value) : undefined;
  const hour = value.slice(11, 13) || "09";
  const minute = value.slice(14, 16) || "00";

  return (
    <fieldset
      disabled={disabled}
      aria-describedby={errorId}
      className="space-y-3"
    >
      <legend className="text-sm font-medium">Draw date and time</legend>
      <Calendar
        mode="single"
        selected={date}
        defaultMonth={date}
        disabled={disabled}
        onSelect={(selected) =>
          onChange(
            selected
              ? `${localInputValue(selected).slice(0, 10)}T${hour}:${minute}`
              : "",
          )
        }
        className="mx-auto rounded-md border"
      />
      <div className="grid grid-cols-2 gap-3">
        {(["Hour", "Minute"] as const).map((label) => (
          <div key={label} className="space-y-1">
            <span className="text-sm font-medium">{label}</span>
            <Select
              value={label === "Hour" ? hour : minute}
              disabled={disabled || !date}
              onValueChange={(selected) => {
                if (!selected) return;
                onChange(
                  `${value.slice(0, 10)}T${label === "Hour" ? selected : hour}:${label === "Minute" ? selected : minute}`,
                );
              }}
            >
              <SelectTrigger aria-label={label} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                container={container}
                alignItemWithTrigger={false}
                collisionBoundary={container ?? undefined}
                className="min-w-(--anchor-width)"
              >
                {Array.from(
                  { length: label === "Hour" ? 24 : 60 },
                  (_, index) => {
                    const option = String(index).padStart(2, "0");
                    return (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    );
                  },
                )}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">24-hour time</p>
    </fieldset>
  );
}
