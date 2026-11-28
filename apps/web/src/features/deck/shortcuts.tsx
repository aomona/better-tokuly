import { useTranslation } from "#/lib/use-translation";

/** The deck's keys, as the help and the settings page list them. */
const SHORTCUTS = [
  { keys: ["1", "…", "9"], label: "jump" },
  { keys: ["[", "]"], label: "focus" },
  { keys: ["{", "}"], label: "move" },
  { keys: ["M"], label: "menu" },
  { keys: ["A"], label: "add" },
  { keys: ["N"], label: "compose" },
  { keys: ["Ctrl", "K"], label: "palette" },
  { keys: ["?"], label: "help" },
] as const;

export function ShortcutList() {
  const { t } = useTranslation("deck");
  return (
    <dl className="flex flex-col gap-1">
      {SHORTCUTS.map((shortcut) => (
        <div key={shortcut.label} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
          <dt className="flex w-24 shrink-0 gap-1">
            {shortcut.keys.map((key) =>
              key === "…" ? (
                <span key={key} className="text-ink-faint">
                  {key}
                </span>
              ) : (
                <kbd
                  key={key}
                  className="inline-grid h-6 min-w-6 place-items-center rounded-md border-2 border-line bg-surface-2 px-1.5 font-sans text-xs font-black text-ink-soft"
                >
                  {key}
                </kbd>
              ),
            )}
          </dt>
          <dd className="min-w-0 flex-1 text-sm font-bold">{t(`shortcuts.${shortcut.label}`)}</dd>
        </div>
      ))}
    </dl>
  );
}
