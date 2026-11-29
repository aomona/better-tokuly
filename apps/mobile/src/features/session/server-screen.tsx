import { checkServer } from "@tokuly/api";
import { serverAddress } from "@tokuly/core/server";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";
import { Button } from "#/components/button";
import { ErrorNote, Page } from "#/components/page";
import { TextField } from "#/components/text-field";
import { ALLOW_LOCAL_HTTP, OFFERED_SERVER, SERVER_URL } from "#/lib/config";
import { switchServer } from "./session";

type Problem = "invalid" | "insecure" | "unreachable" | "notTokuly" | "failed";

/**
 * Which Tokuly server this phone talks to, asked on first launch and from
 * the welcome screen and settings, as Misskey and Mastodon apps do:
 * `tokuly.example` or a full address. It is checked to be a Tokuly server
 * before the app moves there (`switchServer`).
 */
export function ServerScreen() {
  const { t } = useTranslation("mobile");
  const [input, setInput] = useState(SERVER_URL || OFFERED_SERVER);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  async function submit() {
    const address = serverAddress(input, { allowLocalHttp: ALLOW_LOCAL_HTTP });
    if ("problem" in address) return setProblem(address.problem);
    if (address.origin === SERVER_URL) return router.back();
    setBusy(true);
    setProblem(null);
    try {
      const check = await checkServer(address.origin);
      if (check !== "ok") return setProblem(check);
      await switchServer(address.origin);
    } catch {
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page testID="server-screen">
      <Text className="text-2xl font-black text-ink">{t("server.title")}</Text>
      <Text className="text-sm text-ink-soft">{t("server.lead")}</Text>
      <TextField
        testID="server-input"
        label={t("server.label")}
        placeholder="tokuly.example"
        value={input}
        onChangeText={setInput}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        textContentType="URL"
        onSubmitEditing={submit}
      />
      {SERVER_URL ? <Text className="text-xs text-ink-soft">{t("server.switchNote")}</Text> : null}
      {problem && <ErrorNote>{t(`server.${problem}`)}</ErrorNote>}
      <Button
        testID="server-submit"
        size="lg"
        block
        loading={busy}
        disabled={!input.trim()}
        onPress={submit}
      >
        {t("server.submit")}
      </Button>
    </Page>
  );
}
