"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import {
  BILL_CURRENCIES,
  convertCurrencyCents,
  parseCurrencyRate,
} from "@workspace/games-convex-backend/convex/lib/billCurrency";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import { useMutation } from "convex/react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { formatMoney } from "@/lib/settlement";

type Currency = (typeof BILL_CURRENCIES)[number];
type ChangeMode = "keep" | "convert";

export function GroupCurrencyDialog({
  groupId,
  currency,
}: {
  groupId: string;
  currency: string;
}) {
  const updateCurrency = useMutation(api.billEdits.updateGroupCurrency);
  const [open, setOpen] = useState(false);
  const [sourceCurrency, setSourceCurrency] = useState(currency);
  const [targetCurrency, setTargetCurrency] = useState(currency);
  const [mode, setMode] = useState<ChangeMode | "">("");
  const [rate, setRate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const id = useId();

  const openDialog = (nextOpen: boolean) => {
    if (nextOpen) {
      setSourceCurrency(currency);
      setTargetCurrency(currency);
      setMode("");
      setRate("");
    }
    setOpen(nextOpen);
  };

  const currencies = BILL_CURRENCIES.includes(sourceCurrency as Currency)
    ? BILL_CURRENCIES
    : [...BILL_CURRENCIES, sourceCurrency];
  const validRate =
    mode === "convert" &&
    (() => {
      if (!rate.trim()) return false;
      try {
        parseCurrencyRate(rate);
        return true;
      } catch {
        return false;
      }
    })();
  const previewAmount = (() => {
    if (!validRate) return null;
    try {
      return convertCurrencyCents(10_000, rate);
    } catch {
      return null;
    }
  })();
  const canSave =
    targetCurrency !== sourceCurrency &&
    mode !== "" &&
    (mode === "keep" || validRate) &&
    !isSaving;

  const save = async () => {
    if (!canSave) return;
    setIsSaving(true);
    try {
      await updateCurrency({
        groupId: groupId as Id<"bill_groups">,
        expectedCurrency: sourceCurrency,
        currency: targetCurrency as Currency,
        mode,
        ...(mode === "convert" ? { exchangeRate: rate.trim() } : {}),
      });
      toast.success("Group currency updated");
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update currency",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={openDialog}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 cursor-pointer"
            aria-label={`Change currency, currently ${currency}`}
          >
            {currency} Currency
          </Button>
        }
      />
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b p-5 pr-12">
          <DialogTitle>Change group currency</DialogTitle>
          <DialogDescription>
            Choose whether to keep the amounts or convert them with your rate.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <div className="space-y-2">
            <label htmlFor={`${id}-currency`} className="text-sm font-medium">
              New currency
            </label>
            <select
              id={`${id}-currency`}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={targetCurrency}
              onChange={(event) => setTargetCurrency(event.target.value)}
              disabled={isSaving}
            >
              {currencies.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">
              What should happen to the amounts?
            </legend>
            <label className="flex min-h-11 items-start gap-3 rounded-md border p-3">
              <input
                type="radio"
                name={`${id}-mode`}
                value="keep"
                checked={mode === "keep"}
                onChange={() => setMode("keep")}
                disabled={isSaving}
                className="mt-1 size-4 accent-primary"
              />
              <span className="text-sm">Keep the numbers unchanged</span>
            </label>
            <label className="flex min-h-11 items-start gap-3 rounded-md border p-3">
              <input
                type="radio"
                name={`${id}-mode`}
                value="convert"
                checked={mode === "convert"}
                onChange={() => setMode("convert")}
                disabled={isSaving}
                className="mt-1 size-4 accent-primary"
              />
              <span className="text-sm">
                Convert amounts using an exchange rate
              </span>
            </label>
          </fieldset>

          {mode === "convert" && (
            <div className="space-y-3">
              <div className="space-y-2">
                <label htmlFor={`${id}-rate`} className="text-sm font-medium">
                  1 {sourceCurrency} = … {targetCurrency}
                </label>
                <Input
                  id={`${id}-rate`}
                  inputMode="decimal"
                  value={rate}
                  onChange={(event) => setRate(event.target.value)}
                  placeholder="Exchange rate"
                  disabled={isSaving}
                  className="min-h-11"
                />
                {rate.trim() && !validRate && (
                  <p className="text-sm text-destructive" role="alert">
                    Enter a positive rate with up to 8 decimal places.
                  </p>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Example: {formatMoney(10_000, sourceCurrency)} becomes{" "}
                {previewAmount === null
                  ? validRate
                    ? `Less than 0.01 ${targetCurrency}`
                    : `— ${targetCurrency}`
                  : formatMoney(previewAmount, targetCurrency)}
              </p>
            </div>
          )}

          {mode === "keep" ? (
            <p className="text-sm text-muted-foreground">
              Example: {formatMoney(10_000, sourceCurrency)} →{" "}
              {formatMoney(10_000, targetCurrency)}. Expenses and repayments,
              including deleted or undone records, keep their numbers.
            </p>
          ) : mode === "convert" ? (
            <p className="text-sm text-muted-foreground">
              All expenses and repayments update, including deleted or undone
              records. Per-record rounding may slightly change balances.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Deleted expenses and repayments are included in either choice.
            </p>
          )}
        </div>
        <DialogFooter className="shrink-0 flex-col justify-end border-t p-4 sm:flex-row">
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={isSaving}
              >
                Cancel
              </Button>
            }
          />
          <Button
            type="button"
            className="min-h-11"
            onClick={save}
            disabled={!canSave}
          >
            {isSaving ? "Saving…" : "Change currency"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
