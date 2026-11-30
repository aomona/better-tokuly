import { createFileRoute } from "@tanstack/react-router";
import { ImportScreen } from "#/features/footprints/import-screen";

export const Route = createFileRoute("/_app/settings/import")({ component: ImportScreen });
