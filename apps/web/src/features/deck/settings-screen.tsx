import { Link } from "@tanstack/react-router";
import { Page } from "#/components/ui/page";
import { SwitchRow } from "#/components/ui/switch";
import { useTranslation } from "#/lib/use-translation";
import { useDeck, useWideEnough } from "./deck-store";
import { withDeckOff, withDeckOn } from "./layout";
import { ShortcutList } from "./shortcuts";

/** Turning the deck on or off, and its keys. */
export function DeckSettingsScreen() {
  const { t } = useTranslation("deck");
  const wide = useWideEnough();
  const { layout, change } = useDeck();
  return (
    <Page title={t("title")} back="/settings">
      <p className="px-1 text-sm leading-relaxed text-ink-soft">{t("settingsPage.lead")}</p>
      <div className="mt-4 rounded-card bg-surface p-1.5">
        <SwitchRow
          label={t("settingsPage.switch")}
          hint={wide ? t("settingsPage.switchHint") : t("narrow.title")}
          checked={layout.enabled}
          disabled={!wide}
          onChange={(on) => change(on ? withDeckOn : withDeckOff)}
        />
      </div>
      {layout.enabled && wide && (
        <Link
          to="/deck"
          className="pressable sticker mt-4 inline-flex h-11 items-center rounded-full bg-brand px-5 font-bold text-on-brand"
        >
          {t("settingsPage.open")}
        </Link>
      )}
      <h2 className="mt-8 mb-2 px-1 text-sm font-black text-ink-soft">{t("shortcuts.title")}</h2>
      <div className="rounded-card bg-surface p-3">
        <ShortcutList />
      </div>
      <p className="mt-6 px-1 text-xs leading-relaxed text-ink-faint">
        {t("settingsPage.storage")}
      </p>
    </Page>
  );
}
