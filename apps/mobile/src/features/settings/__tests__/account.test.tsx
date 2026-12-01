import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Code, ConnectError, create, identity } from "@tokuly/api";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount, isActive } from "#/features/session/account";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import i18n from "#/lib/i18n";
import { testQueryClient } from "#/testing/query";
import { AccountScreen } from "../account/account-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({
  currentAccount: jest.fn(),
  isActive: jest.fn(() => true),
}));
jest.mock("#/platform/device", () => ({ deviceZone: () => "Asia/Tokyo" }));

const refused = (reason: string) =>
  new ConnectError(reason, Code.FailedPrecondition, { "x-tokuly-error": reason });

type Service = Record<string, (request: never) => Promise<unknown>>;

/** One account's API: what it was asked, and `answers` that replace single methods. */
function account(answers: Service = {}) {
  const calls: { method: string; request: unknown }[] = [];
  const record =
    (method: string, answer: () => unknown = () => ({})) =>
    async (request: unknown) => {
      calls.push({ method, request });
      return answer();
    };
  const service = {
    changeEmail: record("changeEmail"),
    changePassword: record("changePassword"),
    updateProfile: record("updateProfile", () => ({ me: { timeZone: "Europe/London" } })),
    requestEmailVerification: record("requestEmailVerification"),
    getMe: async () => ({ me: { hasPassword: true } }),
    ...answers,
  };
  const updateMe = jest.fn();
  return { object: { service: () => service, session: { updateMe } }, calls, updateMe };
}

async function open(
  main: ReturnType<typeof account>,
  me: { emailVerified?: boolean; hasPassword?: boolean; timeZone?: string } = {},
) {
  jest.mocked(api).mockReturnValue(main.object as never);
  jest
    .mocked(currentAccount)
    .mockReturnValue({ sessionId: "s1", userId: "u1", api: main.object as never });
  useSessionStore.setState({
    state: {
      status: "signedIn",
      sessionId: "s1",
      me: create(identity.MeSchema, {
        user: { id: "u1", handle: "mio" },
        email: "mio@example.com",
        emailVerified: false,
        hasPassword: true,
        timeZone: "Asia/Tokyo",
        ...me,
      }),
    } as never,
  });
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>
        <AccountScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  await screen.findByTestId("account-screen");
}

afterEach(() => {
  useSessionStore.setState({ state: { status: "unknown" } });
  jest.mocked(isActive).mockReturnValue(true);
});

describe("account settings", () => {
  it("reads the account again when it opens, for an email verified outside the app", async () => {
    const main = account({
      getMe: async () => ({ me: { hasPassword: true, emailVerified: true } }),
    });
    await open(main);
    await waitFor(() =>
      expect(main.updateMe).toHaveBeenCalledWith({ hasPassword: true, emailVerified: true }),
    );
  });

  it("shows the address and sends the verification mail again for an unverified one", async () => {
    const alert = jest.spyOn(Alert, "alert").mockClear();
    const main = account();
    await open(main);
    expect(screen.getByTestId("account-email")).toHaveTextContent("mio@example.com");
    await fireEvent.press(screen.getByTestId("account-email-resend"));
    await waitFor(() =>
      expect(main.calls).toEqual([{ method: "requestEmailVerification", request: {} }]),
    );
    expect(alert).toHaveBeenCalledWith("mio@example.com に確認メールを送りました！");
  });

  it("asks for a new address with the password, and keeps the old one until it is verified", async () => {
    const main = account();
    await open(main, { emailVerified: true });
    expect(screen.queryByTestId("account-email-resend")).toBeNull();
    await fireEvent.press(screen.getByTestId("account-email-change"));
    await fireEvent.changeText(screen.getByTestId("account-new-email"), "not an address");
    expect(screen.getByTestId("account-email-submit")).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId("account-new-email"), " New@Example.com ");
    await fireEvent.changeText(screen.getByTestId("account-email-password"), "secret-pass");
    await fireEvent.press(screen.getByTestId("account-email-submit"));
    await waitFor(() =>
      expect(main.calls).toEqual([
        {
          method: "changeEmail",
          request: { newEmail: "New@Example.com", currentPassword: "secret-pass" },
        },
      ]),
    );
    expect(await screen.findByText(/new@example.com に確認メールを送りました/)).toBeTruthy();
    expect(screen.getByTestId("account-email")).toHaveTextContent("mio@example.com");
  });

  it("puts a wrong password under its field", async () => {
    const main = account({
      changeEmail: async () => {
        throw refused("INVALID_CREDENTIALS");
      },
    });
    await open(main);
    await fireEvent.press(screen.getByTestId("account-email-change"));
    await fireEvent.changeText(screen.getByTestId("account-new-email"), "new@example.com");
    await fireEvent.changeText(screen.getByTestId("account-email-password"), "wrong");
    await fireEvent.press(screen.getByTestId("account-email-submit"));
    expect(await screen.findByText("いまのパスワードがちがいます")).toBeTruthy();
  });

  it("changes the password with the current one, clears the form and reads the account again", async () => {
    const alert = jest.spyOn(Alert, "alert").mockClear();
    const main = account();
    await open(main);
    main.updateMe.mockClear();
    expect(screen.getByTestId("account-password-submit")).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId("account-password-current"), "old-pass-1");
    await fireEvent.changeText(screen.getByTestId("account-password-new"), "short");
    expect(screen.getByTestId("account-password-submit")).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId("account-password-new"), "a-long-new-pass");
    await fireEvent.press(screen.getByTestId("account-password-submit"));
    await waitFor(() =>
      expect(main.calls).toEqual([
        {
          method: "changePassword",
          request: { currentPassword: "old-pass-1", newPassword: "a-long-new-pass" },
        },
      ]),
    );
    await waitFor(() => expect(main.updateMe).toHaveBeenCalled());
    expect(alert).toHaveBeenCalledWith(
      "パスワードを変えました！ほかのデバイスはログアウトされました",
    );
    expect(screen.getByTestId("account-password-new").props.value).toBe("");
  });

  it("sets a first password without asking for the current one", async () => {
    const main = account();
    await open(main, { hasPassword: false });
    expect(screen.queryByTestId("account-password-current")).toBeNull();
    await fireEvent.changeText(screen.getByTestId("account-password-new"), "a-long-new-pass");
    await fireEvent.press(screen.getByTestId("account-password-submit"));
    await waitFor(() =>
      expect(main.calls[0]).toEqual({
        method: "changePassword",
        request: { currentPassword: "", newPassword: "a-long-new-pass" },
      }),
    );
  });

  it("picks a time zone by searching, and offers this phone's", async () => {
    const main = account();
    await open(main, { timeZone: "America/New_York" });
    await fireEvent.press(screen.getByTestId("account-time-zone-device"));
    await waitFor(() =>
      expect(main.calls).toEqual([
        { method: "updateProfile", request: { timeZone: "Asia/Tokyo" } },
      ]),
    );

    await fireEvent.press(screen.getByTestId("account-time-zone-change"));
    await fireEvent.changeText(screen.getByTestId("account-time-zone-search"), "london");
    await fireEvent.press(await screen.findByTestId("account-zone-Europe/London"));
    await waitFor(() =>
      expect(main.calls.at(-1)).toEqual({
        method: "updateProfile",
        request: { timeZone: "Europe/London" },
      }),
    );
  });

  it("saves the language on the account, and the screen follows at once", async () => {
    await act(() => i18n.changeLanguage("en"));
    const main = account();
    await open(main);
    expect(screen.getByText("Language")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("account-language"));
    await fireEvent.press(await screen.findByTestId("account-language-ja"));
    await waitFor(() =>
      expect(main.calls).toEqual([{ method: "updateProfile", request: { locale: "ja" } }]),
    );
    // The row names the new language and the texts are in it.
    expect(await screen.findByText("ことば")).toBeTruthy();
    expect(screen.getByText("日本語")).toBeTruthy();
  });

  it("sends a change as the account that made it, and shows nothing once another is active", async () => {
    const alert = jest.spyOn(Alert, "alert").mockClear();
    const main = account({
      changePassword: async () => {
        jest.mocked(isActive).mockReturnValue(false);
        return {};
      },
    });
    const other = account();
    await open(main);
    main.updateMe.mockClear();
    await fireEvent.changeText(screen.getByTestId("account-password-current"), "old-pass-1");
    await fireEvent.changeText(screen.getByTestId("account-password-new"), "a-long-new-pass");
    jest.mocked(api).mockReturnValue(other.object as never);
    await fireEvent.press(screen.getByTestId("account-password-submit"));
    await waitFor(() => expect(jest.mocked(isActive)).toHaveBeenCalled());
    expect(other.calls).toEqual([]);
    expect(main.updateMe).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });
});
