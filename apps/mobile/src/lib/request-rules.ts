import { type RequestRules, requestRules } from "@tokuly/api";
import { useEffect, useState } from "react";

/**
 * The checker of the API's request rules (`requestRules` in `@tokuly/api`),
 * once it has loaded; `undefined` until then (or when loading failed), when
 * the server is the one to say what is wrong.
 */
export function useRequestRules(): RequestRules | undefined {
  const [rules, setRules] = useState<RequestRules>();
  useEffect(() => {
    let current = true;
    requestRules().then(
      (loaded) => current && setRules(loaded),
      () => {},
    );
    return () => {
      current = false;
    };
  }, []);
  return rules;
}
