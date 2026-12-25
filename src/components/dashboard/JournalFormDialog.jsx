import { isTouchLayout } from "@/lib/touchLayout";
import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/forms/FieldError";
import { FormErrorBanner } from "@/components/forms/FormErrorBanner";
import { journalSchema } from "@/schemas/journalSchema";

const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "NZD"];

const selectClass =
  "h-9 w-full rounded-md border border-zinc-800 bg-zinc-900/60 px-3 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 disabled:opacity-50";

export default function JournalFormDialog({ open, onOpenChange, onSubmit }) {
  useLanguage();
  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(journalSchema),
    defaultValues: {
      name: "",
      journalType: "trading",
      startingCapital: "",
      currency: "USD",
      breakEvenMethod: "ratio",
      breakEvenValue: "",
      riskCapital: "starting",
    },
  });

  const breakEvenMethod = useWatch({ control, name: "breakEvenMethod" });

  useEffect(() => {
    if (open)
      reset({
        name: "",
        journalType: "trading",
        startingCapital: "",
        currency: "USD",
        breakEvenMethod: "ratio",
        breakEvenValue: "",
        riskCapital: "starting",
      });
  }, [open, reset]);

  const submit = async (values) => {
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch (err) {
      const message =
        err?.response?.data?.name?.[0] ??
        err?.response?.data?.detail ??
        err.message ??
        "Something went wrong";
      setError("root", { message });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("New Journal")}</DialogTitle>
          <DialogDescription className="sr-only">{t("Configure your new trading journal.")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          {errors.root && <FormErrorBanner message={errors.root.message} />}

          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="journal-name">{t("Journal Name")}</Label>
            <Input
              id="journal-name"
              placeholder={t("e.g. FTMO Challenge, Personal Account")}
              autoFocus={!isTouchLayout()}
              aria-invalid={!!errors.name}
              {...register("name")}
            />
            <FieldError message={errors.name?.message} />
          </div>

          {/* Journal Type */}
          <div className="space-y-1.5">
            <Label htmlFor="journal-type">{t("Journal Type")}</Label>
            <select id="journal-type" className={selectClass} {...register("journalType")}>
              <option value="trading">{t("Trading Journal")}</option>
              <option value="backtest">{t("Backtest Journal")}</option>
            </select>
            <FieldError message={errors.journalType?.message} />
          </div>

          {/* Starting Capital + Currency (side by side) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="starting-capital">{t("Starting Capital")}</Label>
              <Input
                id="starting-capital"
                type="number"
                min="0"
                step="any"
                placeholder={t("Optional if unknown")}
                aria-describedby="starting-capital-help"
                aria-invalid={!!errors.startingCapital}
                {...register("startingCapital")}
              />
              <p id="starting-capital-help" className="text-xs text-muted-foreground">{t("Leave blank if unknown.")}</p>
              <FieldError message={errors.startingCapital?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="currency">{t("Currency")}</Label>
              <select id="currency" className={selectClass} {...register("currency")}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <FieldError message={errors.currency?.message} />
            </div>
          </div>

          <details className="space-y-3">
            <summary className="cursor-pointer text-sm text-muted-foreground">{t("Advanced settings")}</summary>
          {/* Break-Even Method */}
          <div className="space-y-1.5">
            <Label htmlFor="break-even-method">{t("Break-Even Method")}</Label>
            <select id="break-even-method" className={selectClass} {...register("breakEvenMethod")}>
              <option value="ratio">{t("Ratio Based")}</option>
              <option value="profit">{t("Profit Based")}</option>
              <option value="percent">{t("% of capital")}</option>
            </select>
            <FieldError message={errors.breakEvenMethod?.message} />
          </div>

          {/* BE Threshold — label adapts to selected method */}
          <div className="space-y-1.5">
            <Label htmlFor="break-even-value">
              {breakEvenMethod === "profit" ? t("BE Threshold (currency)") : breakEvenMethod === "percent" ? t("BE Threshold (%)") : t("BE Threshold (R)")}
            </Label>
            <Input
              id="break-even-value"
              type="number"
              min="0"
              step="any"
              placeholder={breakEvenMethod === "profit" ? "10" : breakEvenMethod === "percent" ? "0.1" : "0.5"}
              aria-invalid={!!errors.breakEvenValue}
              {...register("breakEvenValue")}
            />
            <FieldError message={errors.breakEvenValue?.message} />
          </div>

          {/* The capital that risk % and % results are measured against. */}
          <div className="space-y-1.5">
            <Label htmlFor="risk-capital">{t("Risk % measured against")}</Label>
            <select id="risk-capital" className={selectClass} {...register("riskCapital")}>
              <option value="starting">{t("Starting capital")}</option>
              <option value="balance">{t("Current balance")}</option>
            </select>
            <FieldError message={errors.riskCapital?.message} />
          </div>

          </details>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >{t("Cancel")}</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t("Creating…") : t("Create Journal")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
