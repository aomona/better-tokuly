import { useEffect } from "react";
import { AppState } from "react-native";
import { Page } from "#/components/page";
import { currentAccount } from "#/features/session/account";
import { useMe } from "#/features/session/store";
import { refreshMe } from "../data";
import { EmailSection } from "./email-section";
import { PasswordSection } from "./password-section";
import { RegionSection } from "./region-section";

/**
 * What signs the account in and where it is: the email, the password, the language and the time zone.
 * The account is read again whenever the screen opens or the app comes back to the front: the
 * verification link of the email is opened outside the app, and its answer must show on return (as
 * the web does when its tab becomes visible).
 */
export function AccountScreen() {
  const me = useMe();
  useEffect(() => {
    const refresh = () => {
      const account = currentAccount();
      if (account) void refreshMe(account);
    };
    refresh();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => listener.remove();
  }, []);
  if (!me?.user) return null;
  return (
    <Page testID="account-screen">
      <EmailSection me={me} />
      <PasswordSection me={me} />
      <RegionSection me={me} />
    </Page>
  );
}
