import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { Button } from "#/components/button";
import { ErrorNote } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";

/** Asks for the second factor of the account a switch goes to. */
export function CodePrompt({
  handle,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  handle: string | null;
  busy: boolean;
  error: string | null;
  onSubmit(code: string): void;
  onCancel(): void;
}) {
  const { t } = useTranslation("accounts");
  const [code, setCode] = useState("");
  const close = () => {
    setCode("");
    onCancel();
  };
  return (
    <Sheet visible={handle !== null} onClose={close} testID="switch-code-sheet">
      <View className="gap-4 px-3 pt-1 pb-4">
        <Text className="text-lg font-black text-ink">
          {t("codeTitle", { handle: handle ?? "" })}
        </Text>
        <Text className="text-sm text-ink-soft">{t("codeLead")}</Text>
        <TextField
          testID="switch-code"
          label={t("code")}
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoFocus
        />
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button block loading={busy} disabled={!code.trim()} onPress={() => onSubmit(code.trim())}>
          {t("codeSubmit")}
        </Button>
      </View>
    </Sheet>
  );
}
