import { type RequestRules, requestRules } from "@tokuly/api";
import { useEffect, useState } from "react";
import { loadModule } from "./load-module";

/**
 * The checker of the API's request rules (`requestRules` in `@tokuly/api`),
 * once its chunk has loaded; `undefined` until then, when the server is the
 * one to say what is wrong.
 */
export function useRequestRules(): RequestRules | undefined {
  const [rules, setRules] = useState<RequestRules>();
  useEffect(() => loadModule(requestRules, setRules), []);
  return rules;
}
