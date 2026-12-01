import { errorReason } from "@tokuly/api";
import * as v from "valibot";
import { errorMessage, reasonText } from "#/lib/errors";

/** The message of the first rule `text` breaks (the rules' messages are the server's reasons), or nothing. */
export function ruleProblem(rule: v.GenericSchema<string>, text: string): string | undefined {
  const result = v.safeParse(rule, text);
  if (result.success) return undefined;
  const reason = result.issues[0]?.message ?? "";
  return reasonText(reason, { namespace: "settings" }) ?? reason;
}

/**
 * Splits a refusal of the server: what belongs under one of the form's fields
 * (`fields` maps the server's reasons to them) and what is for an alert.
 */
export function refusal<Field extends string>(
  error: unknown,
  fields: Record<string, Field>,
): { field: Field; message: string } | { field?: undefined; message: string } {
  const field = fields[errorReason(error) ?? ""];
  const message = errorMessage(error, { namespace: "settings" });
  return field ? { field, message } : { message };
}
