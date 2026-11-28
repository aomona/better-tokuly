import { createFileRoute } from "@tanstack/react-router";
import { DeckScreen } from "#/features/deck/deck-screen";

/** The deck. `?add=<kind>` (a quick search command) asks for a column of that kind. */
export const Route = createFileRoute("/_app/deck")({
  validateSearch: (search: Record<string, unknown>): { add?: string } =>
    typeof search.add === "string" && search.add ? { add: search.add } : {},
  component: DeckPage,
});

function DeckPage() {
  const { add } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <DeckScreen add={add} onAdded={() => void navigate({ search: {}, replace: true })} />;
}
