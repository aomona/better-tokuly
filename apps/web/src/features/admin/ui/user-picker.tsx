import { Autocomplete } from "@base-ui/react/autocomplete";
import { useQuery } from "@tanstack/react-query";
import type { admin } from "@tokuly/api";
import { Search } from "lucide-react";
import { useRef, useState } from "react";
import { useDebounce } from "use-debounce";
import { Avatar } from "#/components/ui/avatar";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/cn";
import { isInputMethodKey } from "#/lib/input-method";
import { useTranslation } from "#/lib/use-translation";
import { userAdminClient } from "../api";

/** Accounts that may work on cases: admins hold the moderator role implicitly. */
const MODERATING_ROLES = ["moderator", "admin"] as const;

async function searchAccounts(query: string, staffOnly: boolean): Promise<admin.AdminUser[]> {
  if (!staffOnly) return (await userAdminClient().searchUsers({ query, page: { limit: 8 } })).users;
  // The API filters by one role at a time.
  const pages = await Promise.all(
    MODERATING_ROLES.map((role) =>
      userAdminClient().searchUsers({ query, role, page: { limit: 8 } }),
    ),
  );
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.users)
    .filter((account) => {
      const id = account.user?.id ?? "";
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
}

/**
 * Finds an account by name, handle, email or ID and hands it to `onPick`.
 * Used wherever the console asks "which user?": assignees, allow-lists,
 * filters, flag previews.
 */
export function UserPicker({
  label,
  placeholder,
  onPick,
  staffOnly = false,
  excludeIds,
  className,
}: {
  label: string;
  placeholder?: string;
  onPick(account: admin.AdminUser): void;
  /** Only moderators and admins (case assignees). */
  staffOnly?: boolean;
  /** Accounts already chosen, left out of the results. */
  excludeIds?: readonly string[];
  className?: string;
}) {
  const { t } = useTranslation("admin");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [query] = useDebounce(text.trim(), 250);
  const results = useQuery({
    queryKey: ["admin", "users", "picker", staffOnly, query],
    queryFn: () => searchAccounts(query, staffOnly),
    enabled: open,
  });
  const accounts = (results.data ?? []).filter(
    (account) => account.user && !excludeIds?.includes(account.user.id),
  );

  const pick = (account: admin.AdminUser) => {
    onPick(account);
    setText("");
    setOpen(false);
  };
  // The line Enter picks: the first one as soon as there are results, or the one walked to.
  const highlighted = useRef<admin.AdminUser | undefined>(undefined);

  return (
    // A combobox (Base UI `Autocomplete`): the field keeps the focus while the arrow keys walk the
    // accounts. They come from the server already matched, so it filters nothing (`mode="none"`).
    <Autocomplete.Root
      items={accounts}
      mode="none"
      inline
      open={open}
      onOpenChange={(next) => !next && setOpen(false)}
      value={text}
      onValueChange={(next, details) => {
        if (details.reason === "item-press") return;
        setText(next);
        setOpen(true);
      }}
      itemToStringValue={(account: admin.AdminUser) => account.user?.handle ?? ""}
      autoHighlight
      onItemHighlighted={(account) => {
        highlighted.current = account;
      }}
    >
      <div className={cn("relative", className)}>
        <div className="flex h-10 items-center gap-2 rounded-control border-2 border-line bg-surface px-3 focus-within:border-brand">
          <Search className="size-4 shrink-0 text-ink-faint" />
          <Autocomplete.Input
            aria-label={label}
            // An inline list is expanded to Base UI for as long as it is mounted, and leaves Escape
            // to us.
            aria-expanded={open && accounts.length > 0}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && open) {
                event.preventDefault();
                setOpen(false);
                return;
              }
              if (event.key !== "Enter" || isInputMethodKey(event)) return;
              event.preventBaseUIHandler();
              event.preventDefault();
              if (open && highlighted.current) pick(highlighted.current);
            }}
            placeholder={placeholder ?? t("common.userSearchPlaceholder")}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-faint"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
          {results.isFetching && open && <Spinner className="size-4 text-ink-faint" />}
        </div>
        {open && (
          <div className="sticker-sm absolute inset-x-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-2xl bg-surface p-1.5">
            {accounts.length === 0 ? (
              <p className="px-3 py-2.5 text-sm text-ink-faint">
                {results.isPending ? t("common.searching") : t("common.noUsers")}
              </p>
            ) : (
              <Autocomplete.List aria-label={label}>
                {accounts.map(
                  (account, index) =>
                    account.user && (
                      <Autocomplete.Item
                        key={account.user.id}
                        value={account}
                        index={index}
                        onClick={(event) => {
                          event.preventBaseUIHandler();
                          pick(account);
                        }}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left outline-none data-[highlighted]:bg-surface-2"
                      >
                        <Avatar user={account.user} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">
                            {account.user.displayName || account.user.handle}
                          </span>
                          <span className="block truncate text-xs text-ink-soft">
                            @{account.user.handle}
                            {account.email && ` · ${account.email}`}
                          </span>
                        </span>
                      </Autocomplete.Item>
                    ),
                )}
              </Autocomplete.List>
            )}
          </div>
        )}
      </div>
    </Autocomplete.Root>
  );
}
