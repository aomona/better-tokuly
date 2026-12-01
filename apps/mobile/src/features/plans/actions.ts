import type { DescService } from "@bufbuild/protobuf";
import type { Client } from "@connectrpc/connect";
import { plans } from "@tokuly/api";
import { Alert } from "react-native";
import { AccountChanged, currentAccount, isActive } from "#/features/session/account";
import { errorMessage } from "#/lib/errors";

/**
 * Sends one request about a plan as the account in use when it was asked,
 * and hands back its answer — or its refusal — only while that account
 * still is (`null` otherwise: whoever took over sees nothing of it).
 */
export function asViewer<R>(
  request: (service: Client<typeof plans.PlanService>) => Promise<R>,
): Promise<R | null> {
  return asAccountInUse(plans.PlanService, request);
}

/** [`asViewer`] for a date poll. */
export function asPollViewer<R>(
  request: (service: Client<typeof plans.PollService>) => Promise<R>,
): Promise<R | null> {
  return asAccountInUse(plans.PollService, request);
}

/** [`asViewer`] for a countdown (`AnniversaryService` holds them). */
export function asCountdownViewer<R>(
  request: (service: Client<typeof plans.AnniversaryService>) => Promise<R>,
): Promise<R | null> {
  return asAccountInUse(plans.AnniversaryService, request);
}

async function asAccountInUse<S extends DescService, R>(
  service: S,
  request: (client: Client<S>) => Promise<R>,
): Promise<R | null> {
  const account = currentAccount();
  if (!account) return null;
  try {
    const answer = await request(account.api.service(service));
    return isActive(account) ? answer : null;
  } catch (error) {
    if (isActive(account)) throw error;
    return null;
  }
}

/** The server's refusal in the app's words; nothing for work an account switch has overtaken. */
export function showPlanError(error: unknown): void {
  if (error instanceof AccountChanged) return;
  Alert.alert(errorMessage(error, { namespace: "plans" }));
}
