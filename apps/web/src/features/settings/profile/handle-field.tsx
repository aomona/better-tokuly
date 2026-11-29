import { useStore } from "@tanstack/react-form";
import { handleInput, handleRefusal, handleRule } from "@tokuly/core/profile/rules";
import { Check, X } from "lucide-react";
import { useState } from "react";
import * as v from "valibot";
import { FormTextField, useFieldContext } from "#/components/ui/form";
import { Spinner } from "#/components/ui/spinner";
import { authClient } from "#/lib/api";

/**
 * The validators of a handle field: the rule as typed, and a moment after
 * typing stops, whether the handle is free (`CheckHandle`). `current` is the
 * account's handle, which needs no asking. `available` is the last handle
 * the server said is free, for `HandleField` to say so.
 */
export function useHandleValidators(current?: string) {
  const [available, setAvailable] = useState<string>();
  const validators = {
    onChange: handleRule,
    onChangeAsyncDebounceMs: 350,
    onChangeAsync: async ({ value, signal }: { value: string; signal: AbortSignal }) => {
      if (value === current || !v.is(handleRule, value)) return undefined;
      try {
        const result = await authClient().checkHandle({ handle: value }, { signal });
        if (!result.available) return handleRefusal(result.reason);
        setAvailable(value);
      } catch {
        // Not knowing is no reason to block: saving checks again.
      }
      return undefined;
    },
  };
  return { validators, available };
}

/** A handle field: lower-cased as typed, with the check's answer next to it. */
export function HandleField({
  label,
  hint,
  availableHint,
  available,
  autoComplete,
}: {
  label: string;
  hint: string;
  /** Said under the field instead of `hint` when the handle is free. */
  availableHint: string;
  /** From `useHandleValidators`. */
  available: string | undefined;
  /** `username` on sign-up; `off` where the account already has one. */
  autoComplete: string;
}) {
  const field = useFieldContext<string>();
  const { isValidating, isTouched, errors } = useStore(field.store, (state) => state.meta);
  const value = useStore(field.store, (state) => state.value);
  const refused = errors.length > 0;
  const free = !isValidating && !refused && value === available;
  return (
    <FormTextField
      live
      input={handleInput}
      label={label}
      hint={free ? <span className="font-bold text-success">{availableHint}</span> : hint}
      autoComplete={autoComplete}
      autoCapitalize="none"
      spellCheck={false}
      maxLength={24}
      trailing={
        isValidating ? (
          <Spinner className="mr-2 size-5 text-ink-faint" />
        ) : free ? (
          <Check className="mr-2 size-5 text-success" aria-hidden />
        ) : refused && isTouched ? (
          <X className="mr-2 size-5 text-danger" aria-hidden />
        ) : null
      }
    />
  );
}
