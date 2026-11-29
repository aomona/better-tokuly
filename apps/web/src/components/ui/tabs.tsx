import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { cn } from "#/lib/cn";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  /** Small count shown after the label. */
  badge?: number;
}

/**
 * A pill-shaped segmented control for switching views within a page: Base UI
 * `Tabs` (WAI-ARIA tabs: the arrow keys move between them, Enter or Space
 * chooses). The view each tab shows is the page's own, not a tab panel.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: TabItem<T>[];
  value: T;
  onChange(value: T): void;
  className?: string;
}) {
  return (
    <BaseTabs.Root
      value={value}
      // Only a person's choice: Base UI also reports the tab it falls back to by itself.
      onValueChange={(next, details) => details.reason === "none" && onChange(next as T)}
      // No box of its own: the list lays out in the page as the tablist always has.
      className="contents"
    >
      <BaseTabs.List
        className={cn(
          "scrollbar-none inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface-2 p-1",
          className,
        )}
      >
        {items.map((item) => (
          <BaseTabs.Tab
            key={item.value}
            value={item.value}
            className={cn(
              "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-ink-soft transition-colors outline-none hover:text-ink",
              "focus-visible:ring-[3px] focus-visible:ring-brand/40",
              "data-[active]:sticker-sm data-[active]:bg-surface data-[active]:text-ink",
            )}
          >
            {item.label}
            {item.badge ? (
              <span className="rounded-full bg-pink px-1.5 text-[11px] font-black text-white">
                {item.badge}
              </span>
            ) : null}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
    </BaseTabs.Root>
  );
}
