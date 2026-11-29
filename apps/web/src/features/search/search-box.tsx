import type { search } from "@tokuly/api";
import { MAX_QUERY_LENGTH } from "@tokuly/core/search";
import { Search, X } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";
import { SEARCH_BOX_ATTRIBUTE } from "./palette";
import {
  SuggestionInput,
  SuggestionList,
  SuggestionRoot,
  useOpenSuggestion,
} from "./suggestion-list";
import { useSuggestions } from "./typeahead";

/**
 * The search field of `/search`: answers while typing with completions and
 * things to jump to (a combobox, `SuggestionRoot`): arrow keys walk the list,
 * Enter searches for the text or opens the highlighted line, Escape closes the
 * list.
 */
export function SearchBox({
  query,
  kind,
  onSearch,
  autoFocus,
  className,
}: {
  /** The query the page shows (from the address); the field follows it. */
  query: string;
  /** The open tab: typeahead hits are limited to it. */
  kind?: search.SearchKind;
  onSearch(query: string): void;
  autoFocus?: boolean;
  className?: string;
}) {
  const { t } = useTranslation("search");
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(query);
  const [open, setOpen] = useState(false);
  // Back, forward and links change the query from outside: the field shows it.
  const [applied, setApplied] = useState(query);
  if (applied !== query) {
    setApplied(query);
    setText(query);
  }

  // Before a first search the page under the field already shows recent searches and trends.
  const { suggestions, loading } = useSuggestions(text, {
    kind,
    idle: query !== "",
    enabled: open,
  });
  const submit = (value: string) => {
    const next = value.trim();
    setOpen(false);
    if (!next) return;
    setText(next);
    input.current?.blur();
    onSearch(next);
  };
  const openSuggestion = useOpenSuggestion(submit);
  const choose: typeof openSuggestion = (suggestion) => {
    setOpen(false);
    input.current?.blur();
    openSuggestion(suggestion);
  };
  const expanded = open && suggestions.length > 0;

  return (
    <SuggestionRoot
      suggestions={open ? suggestions : []}
      text={text}
      onText={(next) => {
        setText(next);
        setOpen(true);
      }}
      open={expanded}
      // Escape closes the list; the field stays as it is.
      onOpenChange={(next) => !next && setOpen(false)}
      onChoose={choose}
      onSubmit={() => submit(text)}
    >
      <search className={cn("relative block", className)}>
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            submit(text);
          }}
          className="sticker flex h-14 items-center gap-2 rounded-full bg-surface pr-2 pl-5 focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-brand focus-within:outline-solid"
        >
          <Search className="size-5 shrink-0 text-ink-soft" aria-hidden />
          <SuggestionInput
            ref={input}
            {...{ [SEARCH_BOX_ATTRIBUTE]: "" }}
            aria-label={t("box.label")}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            placeholder={t("box.placeholder")}
            maxLength={MAX_QUERY_LENGTH}
            // The explore page exists to be typed into.
            autoFocus={autoFocus}
            enterKeyHint="search"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-full min-w-0 flex-1 bg-transparent text-[17px] font-bold outline-none placeholder:font-normal placeholder:text-ink-faint"
          />
          {loading && open && <Spinner className="size-5 shrink-0 text-ink-faint" />}
          {text && (
            <button
              type="button"
              aria-label={t("box.clear")}
              // Keep the field focused: clearing is the start of typing something else.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setText("");
                setOpen(true);
                input.current?.focus();
              }}
              className="grid size-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-surface-2 hover:text-ink"
            >
              <X className="size-5" />
            </button>
          )}
        </form>
        {expanded && (
          <div className="sticker absolute inset-x-0 top-full z-30 mt-2 max-h-[min(26rem,60dvh)] overflow-y-auto rounded-3xl bg-surface p-1.5">
            <SuggestionList label={t("suggest.label")} suggestions={suggestions} />
          </div>
        )}
      </search>
    </SuggestionRoot>
  );
}
