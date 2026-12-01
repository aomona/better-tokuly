import { createFileRoute } from "@tanstack/react-router";
import { StudioOverview } from "#/features/creator-studio/overview-screen";

export const Route = createFileRoute("/_app/studio/")({ component: StudioOverview });
