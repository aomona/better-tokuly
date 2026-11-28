import { createFileRoute } from "@tanstack/react-router";
import { FederationScreen } from "#/features/federation/federation-screen";

export const Route = createFileRoute("/_app/settings/federation")({ component: FederationScreen });
