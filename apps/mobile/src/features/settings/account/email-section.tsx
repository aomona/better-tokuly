import { useMutation } from "@tanstack/react-query";
import { identity } from "@tokuly/api";
import { emailRule } from "@tokuly/core/session/rules";
import { BadgeCheck, MailWarning } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
import { Button } from "#/components/button";
import { Section } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { asAccount } from "#/features/session/as-account";
import { INK_ON_BRIGHT } from "#/lib/theme";
import { refusal, ruleProblem } from "./field-error";

/** Which field a refusal of the server belongs under. */
const FIELD_OF_REASON = {
  INVALID_CREDENTIALS: "password",
  EMAIL_INVALID: "email",
  EMAIL_TAKEN: "email",
  EMAIL_UNCHANGED: "email",
} as const;

/** The sign-in email: whether it is verified, sending the verification mail again, changing it. */
export function EmailSection({ me }: { me: identity.Me }) {
  const { t } = useTranslation("settings");
  const [changing, setChanging] = useState(false);
  // A requested change only applies once the new address is verified.
  const [pending, setPending] = useState<string | null>(null);
  const resend = useMutation({
    mutationFn: () =>
      asAccount((account) =>
        account.api.service(identity.AuthService).requestEmailVerification({}),
      ),
    onSuccess: (sent) => {
      if (sent) Alert.alert(t("account.email.verificationSent", { email: me.email }));
    },
    onError: (error) => Alert.alert(refusal(error, {}).message),
  });
  const Icon = me.emailVerified ? BadgeCheck : MailWarning;
  return (
    <Section title={t("account.email.title")}>
      <View className="gap-3 p-4">
        <Text testID="account-email" selectable className="text-lg font-black text-ink">
          {me.email}
        </Text>
        <View
          className={`flex-row items-center gap-1.5 self-start rounded-full px-3 py-1 ${me.emailVerified ? "bg-mint" : "bg-sun"}`}
        >
          <Icon size={14} color={INK_ON_BRIGHT} />
          <Text className="text-xs font-black" style={{ color: INK_ON_BRIGHT }}>
            {me.emailVerified ? t("account.email.verified") : t("account.email.unverified")}
          </Text>
        </View>
        {!me.emailVerified && (
          <Text className="text-sm text-ink-soft">{t("account.email.unverifiedLead")}</Text>
        )}
        {pending && pending !== me.email && (
          <Text
            accessibilityRole="alert"
            className="rounded-control bg-brand-soft px-4 py-3 text-sm font-bold text-ink"
          >
            {t("account.email.changePending", { email: pending })}
          </Text>
        )}
        <View className="flex-row flex-wrap gap-2">
          {!me.emailVerified && (
            <Button
              testID="account-email-resend"
              size="sm"
              variant="lime"
              loading={resend.isPending}
              onPress={() => resend.mutate()}
            >
              {t("account.email.resend")}
            </Button>
          )}
          <Button
            testID="account-email-change"
            size="sm"
            variant="secondary"
            onPress={() => setChanging(true)}
          >
            {t("account.email.change")}
          </Button>
        </View>
      </View>
      <ChangeEmailSheet
        visible={changing}
        hasPassword={me.hasPassword}
        onClose={() => setChanging(false)}
        onRequested={(email) => {
          setPending(email);
          setChanging(false);
        }}
      />
    </Section>
  );
}

function ChangeEmailSheet({
  visible,
  hasPassword,
  onClose,
  onRequested,
}: {
  visible: boolean;
  hasPassword: boolean;
  onClose(): void;
  onRequested(email: string): void;
}) {
  const { t } = useTranslation(["settings", "common"]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const change = useMutation({
    mutationFn: async () => {
      const newEmail = email.trim();
      const sent = await asAccount((account) =>
        account.api
          .service(identity.AccountService)
          .changeEmail({ newEmail, currentPassword: password }),
      );
      return sent ? newEmail.toLowerCase() : undefined;
    },
    onSuccess: (requested) => {
      if (!requested) return;
      Alert.alert(t("settings:account.email.changeSent"));
      setEmail("");
      setPassword("");
      setError(null);
      onRequested(requested);
    },
    onError: (failure) => setError(refusal(failure, FIELD_OF_REASON)),
  });
  const emailProblem = email === "" ? undefined : ruleProblem(emailRule, email.trim());
  const ready = email.trim() !== "" && !emailProblem && (!hasPassword || password !== "");
  const under = (field: string) => (error?.field === field ? error.message : undefined);
  return (
    <Sheet visible={visible} onClose={onClose} testID="account-email-sheet">
      <View className="gap-4 px-4 pt-2 pb-6">
        <Text className="text-lg font-black text-ink">
          {t("settings:account.email.changeTitle")}
        </Text>
        <Text className="text-sm text-ink-soft">{t("settings:account.email.changeLead")}</Text>
        <TextField
          testID="account-new-email"
          label={t("settings:account.email.newEmail")}
          value={email}
          onChangeText={setEmail}
          error={emailProblem ?? under("email")}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        {hasPassword && (
          <TextField
            testID="account-email-password"
            label={t("settings:account.password.current")}
            value={password}
            onChangeText={setPassword}
            error={under("password")}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
          />
        )}
        {error && !error.field && (
          <Text accessibilityRole="alert" className="text-sm font-bold text-danger">
            {error.message}
          </Text>
        )}
        <View className="flex-row justify-end gap-2">
          <Button variant="ghost" onPress={onClose} disabled={change.isPending}>
            {t("common:actions.cancel")}
          </Button>
          <Button
            testID="account-email-submit"
            loading={change.isPending}
            disabled={!ready}
            onPress={() => {
              setError(null);
              change.mutate();
            }}
          >
            {t("settings:account.email.changeSubmit")}
          </Button>
        </View>
      </View>
    </Sheet>
  );
}
