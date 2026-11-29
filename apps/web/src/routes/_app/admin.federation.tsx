import { createFileRoute } from "@tanstack/react-router";
import { ServersScreen } from "#/features/federation/admin/servers-screen";

export const Route = createFileRoute("/_app/admin/federation")({ component: ServersScreen });
