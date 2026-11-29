import { Autocomplete } from "@base-ui/react/autocomplete";
import { useRouter } from "@tanstack/react-router";
import { search } from "@tokuly/api";
import { extraFlag, extraNumber, extraText, hitExtra, isKind, kindSlug } from "@tokuly/core/search";
import { BadgeCheck, Clock, CornerDownLeft, Search, TrendingUp, X } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useRef,
} from "react";
import { Avatar } from "#/components/ui/avatar";
import { cn } from "#/lib/cn";
import { isInputMethodKey } from "#/lib/input-method";
import { useTranslation } from "#/lib/use-translation";
import { COMMAND_NAMESPACES, type PaletteCommand } from "#/seams/commands";
import { HUB_NAMESPACES } from "#/seams/hub";
import { useHistoryActions } from "./api";
import { hitHref } from "./hit-href";
import { useHasKeyboard } from "./hooks";
import { KindTile } from "./kind-icon";
import type { Suggestion, SuggestionGroup } from "./suggestions";

/** What a suggestion reads as in the field, for the combobox's own use (screen readers, typing ahead). */
const textOf = (suggestion: Suggestion): string =>
  suggestion.type === "hit"
    ? suggestion.hit.title
    : suggestion.type === "destination"
      ? suggestion.tile.label
      : suggestion.type === "command"
        ? suggestion.command.label
        : suggestion.query;

/**
 * A search field with its suggestions: Base UI's `Autocomplete` (the WAI-ARIA
 * combobox). The field keeps the focus while the arrow keys walk the list
 * (virtual focus, `aria-activedescendant`); nothing is highlighted until an
 * arrow key is pressed or the pointer is over a line, so Enter searches for
 * what was typed — or opens the highlighted line. The list is ours to place
 * (`inline`): under the field, or inside the palette. The suggestions come
 * from the server already matched, so the combobox filters nothing and leaves
 * the text as typed (`mode="none"`). Put `SuggestionInput` and
 * `SuggestionList` inside.
 */
export function SuggestionRoot({
  suggestions,
  text,
  onText,
  open,
  onOpenChange,
  onChoose,
  onSubmit,
  children,
}: {
  suggestions: Suggestion[];
  text: string;
  onText(text: string): void;
  /** Whether the list is shown. */
  open: boolean;
  onOpenChange?(open: boolean): void;
  onChoose(suggestion: Suggestion): void;
  onSubmit(): void;
  children: ReactNode;
}) {
  const highlighted = useRef<Suggestion | undefined>(undefined);
  const expanded = open && suggestions.length > 0;
  return (
    <ChoiceContext.Provider value={{ highlighted, expanded, onOpenChange, onChoose, onSubmit }}>
      <Autocomplete.Root
        items={suggestions}
        mode="none"
        inline
        open={open}
        onOpenChange={(next) => onOpenChange?.(next)}
        value={text}
        onValueChange={(next, details) => details.reason !== "item-press" && onText(next)}
        itemToStringValue={textOf}
        onItemHighlighted={(value) => {
          highlighted.current = value;
        }}
      >
        {children}
      </Autocomplete.Root>
    </ChoiceContext.Provider>
  );
}

const ChoiceContext = createContext<{
  highlighted: RefObject<Suggestion | undefined>;
  /** Whether the list is on screen (an inline list counts as always expanded to Base UI). */
  expanded: boolean;
  onOpenChange?(open: boolean): void;
  onChoose(suggestion: Suggestion): void;
  onSubmit(): void;
}>({
  highlighted: { current: undefined },
  expanded: false,
  onChoose: () => {},
  onSubmit: () => {},
});

/**
 * The field of a `SuggestionRoot`. Enter opens the highlighted line, or
 * searches for the text when none is; Escape closes the list when it is the
 * root's to close (an inline list leaves Escape to us, and a palette without
 * `onOpenChange` lets it close the dialog). Keys pressed while an input method
 * is composing (choosing kanji) are its own. Base UI calls an inline list
 * expanded for as long as it is mounted, so `aria-expanded` says whether ours
 * is shown.
 */
export function SuggestionInput({
  onKeyDown,
  ...props
}: ComponentProps<typeof Autocomplete.Input>) {
  const { highlighted, expanded, onOpenChange, onChoose, onSubmit } = useContext(ChoiceContext);
  return (
    <Autocomplete.Input
      {...props}
      aria-expanded={expanded}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key === "Escape" && expanded && onOpenChange) {
          event.preventDefault();
          onOpenChange(false);
          return;
        }
        if (event.key !== "Enter" || isInputMethodKey(event)) return;
        // Our Enter, not the combobox's (which would put the line's text into the field).
        event.preventBaseUIHandler();
        event.preventDefault();
        const chosen = highlighted.current;
        if (chosen) onChoose(chosen);
        else onSubmit();
      }}
    />
  );
}

/** Opens what a suggestion stands for: a result page for a query, the subject's own page for a hit. */
export function useOpenSuggestion(
  onSearch: (query: string) => void,
): (suggestion: Suggestion) => void {
  const router = useRouter();
  return (suggestion) => {
    if (suggestion.type === "hit") void router.navigate({ href: hitHref(suggestion.hit) });
    else if (suggestion.type === "destination") void router.navigate({ to: suggestion.tile.to });
    else if (suggestion.type === "command") void router.navigate({ href: suggestion.command.href });
    else onSearch(suggestion.query);
  };
}

/** The suggestions of a `SuggestionRoot` as its listbox, in groups under their headings. */
export function SuggestionList({
  label,
  suggestions,
  className,
}: {
  label: string;
  suggestions: Suggestion[];
  className?: string;
}) {
  const { t } = useTranslation("search");
  const { forget } = useHistoryActions();
  const { onChoose } = useContext(ChoiceContext);

  const headings: Partial<Record<SuggestionGroup, string>> = {
    recent: t("recent.title"),
    trending: t("trending.title"),
    hits: t("suggest.jumpTo"),
    destinations: t("suggest.destinations"),
    commands: t("suggest.commands"),
  };
  return (
    <Autocomplete.List aria-label={label} className={cn("flex flex-col", className)}>
      {suggestions.map((suggestion, index) => {
        const heading =
          suggestion.group !== suggestions[index - 1]?.group
            ? headings[suggestion.group]
            : undefined;
        return (
          <div key={suggestion.id} role="presentation">
            {heading && (
              <p className="px-3 pt-3 pb-1 text-xs font-black text-ink-faint">{heading}</p>
            )}
            <div className="group/line flex items-center rounded-2xl has-[[data-highlighted]]:bg-surface-2">
              <Autocomplete.Item
                value={suggestion}
                index={index}
                onClick={(event) => {
                  event.preventBaseUIHandler();
                  onChoose(suggestion);
                }}
                className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-1.5 outline-none"
              >
                <SuggestionFace suggestion={suggestion} />
              </Autocomplete.Item>
              {suggestion.type === "query" && suggestion.recentId && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={t("recent.forget", { query: suggestion.query })}
                  // Keep the field focused: the list stays while a line is forgotten.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => forget.mutate(suggestion.recentId as string)}
                  className="mr-1.5 grid size-9 shrink-0 place-items-center rounded-full text-ink-faint hover:bg-surface-3 hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </Autocomplete.List>
  );
}

const iconTile = "grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-soft";

function SuggestionFace({ suggestion }: { suggestion: Suggestion }) {
  const { t } = useTranslation("search");
  const { t: tileName } = useTranslation(HUB_NAMESPACES, { useSuspense: false });
  const keyboard = useHasKeyboard();
  if (suggestion.type === "search") {
    return (
      <>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-on-brand">
          <Search className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1 truncate font-bold">
          {t("suggest.searchFor", { query: suggestion.query })}
        </span>
        {keyboard && (
          <CornerDownLeft
            className="hidden size-4 shrink-0 text-ink-faint group-has-[[data-highlighted]]/line:block"
            aria-hidden
          />
        )}
      </>
    );
  }
  if (suggestion.type === "destination") {
    const Icon = suggestion.tile.icon;
    return (
      <>
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink text-[#17122b]",
            suggestion.tile.tint,
          )}
        >
          <Icon className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1 truncate font-bold">{tileName(suggestion.tile.label)}</span>
      </>
    );
  }
  if (suggestion.type === "command") return <CommandFace command={suggestion.command} />;
  if (suggestion.type === "query") {
    return (
      <>
        {suggestion.source === "trending" ? (
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-xl text-sm font-black tabular-nums",
              (suggestion.rank ?? 9) <= 3 ? "bg-pink text-white" : "bg-surface-2 text-ink-soft",
            )}
          >
            {suggestion.rank}
          </span>
        ) : (
          <span className={iconTile}>
            {suggestion.source === "recent" ? (
              <Clock className="size-[18px]" />
            ) : (
              <TrendingUp className="size-[18px]" />
            )}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate font-bold">{suggestion.query}</span>
        <span className="sr-only">{t(`suggest.source.${suggestion.source}`)}</span>
      </>
    );
  }
  return <HitFace hit={suggestion.hit} />;
}

/** A command in one line: its icon, its name and what it does. */
function CommandFace({ command }: { command: PaletteCommand }) {
  const { t } = useTranslation(COMMAND_NAMESPACES, { useSuspense: false });
  const Icon = command.icon;
  return (
    <>
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink text-[#17122b]",
          command.tint,
        )}
      >
        <Icon className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1 truncate font-bold">{t(command.label)}</span>
      {command.hint && (
        <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-black text-ink-soft">
          {t(command.hint)}
        </span>
      )}
    </>
  );
}

/** A top hit in one line: its picture (or its kind's icon), its name and what it is. */
function HitFace({ hit }: { hit: search.SearchHit }) {
  const { t } = useTranslation("search");
  const extra = hitExtra(hit);
  const kindName = isKind(hit.kind) ? t(`kinds.${kindSlug(hit.kind)}`) : "";
  let detail = kindName;
  if (hit.kind === search.SearchKind.USER || hit.kind === search.SearchKind.CHANNEL) {
    const handle =
      extraText(extra, "handle") || (hit.kind === search.SearchKind.USER ? hit.owner?.handle : "");
    detail = handle ? `@${handle} · ${kindName}` : kindName;
  } else if (hit.kind === search.SearchKind.HASHTAG) {
    const count = extraNumber(extra, "note_count");
    detail = count === undefined ? kindName : t("hit.noteCount", { count });
  } else if (hit.owner && !hit.owner.deleted) {
    detail = `${kindName} · ${hit.owner.displayName || hit.owner.handle}`;
  }
  return (
    <>
      {hit.kind === search.SearchKind.USER && hit.owner ? (
        <Avatar user={hit.owner} size="sm" className="mx-0.5" />
      ) : hit.imageUrl ? (
        <img
          src={hit.imageUrl}
          alt=""
          className="size-9 shrink-0 rounded-xl bg-surface-3 object-cover"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      ) : (
        <KindTile kind={hit.kind} className="size-9 rounded-xl" iconClassName="size-[18px]" />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1">
          <span className="truncate font-bold">{hit.title}</span>
          {extraFlag(extra, "verified") && (
            <BadgeCheck className="size-4 shrink-0 text-brand" aria-label={t("hit.verified")} />
          )}
        </span>
        <span className="block truncate text-xs text-ink-soft">{detail}</span>
      </span>
    </>
  );
}
