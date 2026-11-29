import { common } from "@tokuly/api";
import { Copy, ExternalLink, LogIn, Radio, Server } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "#/components/button";
import { api, authClient } from "#/lib/api";
import { APP_VERSION, SERVER_URL } from "#/lib/config";
import { copyText, deviceId, deviceName, openInBrowser } from "#/lib/desktop";
import { type DeviceCode, deviceLogin } from "./device-login";

type Phase =
  | { kind: "idle"; problem?: "denied" | "expired" | "failed" }
  | { kind: "starting" }
  | { kind: "waiting"; code: DeviceCode };

/**
 * Signing in: the studio shows a code, the person's browser (where they are
 * signed in already) approves it, and the session arrives here. No password
 * is ever typed into the studio. The server it signs in to can be changed here.
 */
export function SignInScreen({ onChangeServer }: { onChangeServer(): void }) {
  const { t } = useTranslation("studio");
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const attempt = useRef<AbortController | null>(null);
  useEffect(() => () => attempt.current?.abort(), []);

  const start = async () => {
    attempt.current?.abort();
    const controller = new AbortController();
    attempt.current = controller;
    setPhase({ kind: "starting" });
    try {
      const result = await deviceLogin({
        auth: authClient(),
        client: {
          platform: common.Platform.DESKTOP,
          deviceName: deviceName(),
          appVersion: APP_VERSION,
          deviceId: deviceId(),
          locale: navigator.language,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        onCode: (code) => {
          setPhase({ kind: "waiting", code });
          void openInBrowser(code.verificationUrl);
        },
        signal: controller.signal,
      });
      if (result.kind === "approved") {
        // The session's subscribers take the app from here.
        if (!(await api.session.adopt(result.auth))) setPhase({ kind: "idle", problem: "failed" });
      } else setPhase({ kind: "idle", problem: result.kind });
    } catch {
      if (!controller.signal.aborted) setPhase({ kind: "idle", problem: "failed" });
    }
  };

  const cancel = () => {
    attempt.current?.abort();
    setPhase({ kind: "idle" });
  };

  return (
    <main className="grid h-full place-items-center overflow-y-auto p-6" data-testid="sign-in">
      <div className="sticker flex w-full max-w-md flex-col gap-5 rounded-card bg-surface p-7">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand text-on-brand">
            <Radio className="size-6" />
          </span>
          <span className="text-xl font-black">{t("appName")}</span>
        </div>
        {phase.kind === "waiting" ? (
          <Waiting code={phase.code} onCancel={cancel} />
        ) : (
          <>
            <div>
              <h1 className="text-2xl leading-snug font-black">{t("signIn.title")}</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("signIn.lead")}</p>
            </div>
            {phase.kind === "idle" && phase.problem && (
              <p
                role="alert"
                className="rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold text-danger"
              >
                {t(`signIn.${phase.problem}`)}
              </p>
            )}
            <Button
              icon={<LogIn />}
              loading={phase.kind === "starting"}
              onClick={() => void start()}
            >
              {phase.kind === "starting" ? t("signIn.starting") : t("signIn.start")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Server />}
              onClick={onChangeServer}
              data-testid="change-server"
            >
              {t("server.change")} · {new URL(SERVER_URL).host}
            </Button>
          </>
        )}
      </div>
    </main>
  );
}

function Waiting({ code, onCancel }: { code: DeviceCode; onCancel(): void }) {
  const { t } = useTranslation("studio");
  const minutes = useMinutesLeft(code.expiresAtMs);
  return (
    <div className="flex flex-col gap-4" data-testid="device-code">
      <div>
        <h1 className="text-xl font-black">{t("signIn.codeTitle")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("signIn.codeLead")}</p>
      </div>
      <div className="rounded-2xl bg-brand-soft px-4 py-5 text-center">
        <p className="text-xs font-black text-brand-strong">{t("signIn.codeLabel")}</p>
        <p
          className="selectable mt-1 font-mono text-4xl font-black tracking-[0.2em]"
          data-testid="user-code"
        >
          {code.userCode}
        </p>
        <p className="mt-2 text-xs font-bold text-ink-soft" aria-live="polite">
          {t("signIn.waiting")} · {t("signIn.expiresIn", { minutes })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<ExternalLink />}
          onClick={() => void openInBrowser(code.verificationUrl)}
        >
          {t("signIn.openAgain")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<Copy />}
          onClick={async () => {
            if (await copyText(code.verificationUrl)) toast.success(t("signIn.linkCopied"));
          }}
        >
          {t("signIn.copyLink")}
        </Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          {t("signIn.cancel")}
        </Button>
      </div>
      <p className="text-xs leading-relaxed text-ink-faint">{t("signIn.safety")}</p>
    </div>
  );
}

/** Whole minutes until `atMs`, at least 1, counting down. */
function useMinutesLeft(atMs: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);
  return Math.max(1, Math.ceil((atMs - now) / 60_000));
}
