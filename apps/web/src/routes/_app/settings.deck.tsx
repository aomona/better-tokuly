import { createFileRoute } from "@tanstack/react-router";
import { DeckSettingsScreen } from "#/features/deck/settings-screen";

export const Route = createFileRoute("/_app/settings/deck")({ component: DeckSettingsScreen });
