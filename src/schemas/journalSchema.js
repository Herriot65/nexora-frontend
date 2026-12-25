import { z } from "zod";

export const journalSchema = z.object({
  name: z.string().min(1, "Journal name is required"),
  journalType: z.enum(["trading", "backtest"], {
    required_error: "Journal type is required",
  }),
  startingCapital: z.preprocess(
    value => value === "" || value == null ? undefined : value,
    z.coerce.number().min(0, "Must be 0 or greater").optional(),
  ),
  currency: z.string().min(1, "Currency is required"),
  breakEvenMethod: z.enum(["ratio", "profit", "percent"], {
    required_error: "Break-even method is required",
  }),
  breakEvenValue: z.coerce
    .number({ invalid_type_error: "Must be a number" })
    .min(0, "Must be 0 or greater")
    .optional(),
  riskCapital: z.enum(["starting", "balance"]).optional(),
}).superRefine((values, ctx) => {
  // Percent and balance are measured against a capital.
  if (Number(values.startingCapital) > 0) return;
  if (values.breakEvenMethod === "percent")
    ctx.addIssue({ code: "custom", path: ["breakEvenMethod"], message: "Set a starting capital to use a threshold in %" });
  if (values.riskCapital === "balance")
    ctx.addIssue({ code: "custom", path: ["riskCapital"], message: "Set a starting capital to measure risk against the balance" });
});
