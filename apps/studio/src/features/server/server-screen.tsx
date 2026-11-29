import { checkServer } from "@tokuly/api";
import { serverAddress } from "@tokuly/core/server";
import { ArrowLeft, Radio, Server } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "#/components/button";
import { ALLOW_LOCAL_HTTP, OFFERED_SERVER, SERVER_URL, switchServer } from "#/lib/config";

type Problem = "invalid" | "insecure" | "unreachable" | "notTokuly" | "notKept";

/**
 * Which Tokuly server the studio talks to, asked on first launch and from the
 * sign-in screen, as Misskey and Mastodon clients do: `tokuly.example` or a
 * full address. It is checked to be a Tokuly server before it is kept.
 */
export function ServerScreen({ onBack }: { onBack?: () => void }) {
  const { t } = useTranslation("studio");
  const [input, setInput] = useState(SERVER_URL || OFFERED_SERVER);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const address = serverAddress(input, { allowLocalHttp: ALLOW_LOCAL_HTTP });
    if ("problem" in address) return setProblem(address.problem);
    if (address.origin === SERVER_URL) return onBack?.();
    setChecking(true);
    setProblem(null);
    const check = await checkServer(address.origin);
    if (check !== "ok") {
      setChecking(false);
      return setProblem(check);
    }
    if (!switchServer(address.origin)) {
      setChecking(false);
      setProblem("notKept");
    }
  };

  return (
    <main className="grid h-full place-items-center overflow-y-auto p-6" data-testid="server">
      <form
        className="sticker flex w-full max-w-md flex-col gap-5 rounded-card bg-surface p-7"
        onSubmit={(event) => void submit(event)}
      >
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand text-on-brand">
            <Radio className="size-6" />
          </span>
          <span className="text-xl font-black">{t("appName")}</span>
        </div>
        <div>
          <h1 className="text-2xl leading-snug font-black">{t("server.title")}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("server.lead")}</p>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          {t("server.label")}
          <input
            className="h-11 rounded-control border-2 border-line bg-surface px-3 font-medium focus:border-brand"
            value={input}
            placeholder="tokuly.example"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="url"
            onChange={(event) => setInput(event.target.value)}
            data-testid="server-input"
          />
        </label>
        {problem && (
          <p
            role="alert"
            className="rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold text-danger"
          >
            {t(`server.${problem}`)}
          </p>
        )}
        <Button type="submit" icon={<Server />} loading={checking}>
          {checking ? t("server.checking") : t("server.submit")}
        </Button>
        {onBack && (
          <Button type="button" variant="ghost" size="sm" icon={<ArrowLeft />} onClick={onBack}>
            {t("server.back")}
          </Button>
        )}
      </form>
    </main>
  );
}
