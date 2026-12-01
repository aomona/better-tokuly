import { api } from "#/lib/api";
import type { Account } from "../account";
import { asAccount } from "../as-account";
import { useSessionStore } from "../store";

jest.mock("#/lib/api", () => ({ api: jest.fn() }));

const signedIn = (sessionId: string) =>
  useSessionStore.setState({
    state: { status: "signedIn", sessionId, me: { user: { id: sessionId } } } as never,
  });

describe("asAccount", () => {
  const session = { service: jest.fn() };

  beforeEach(() => {
    jest.mocked(api).mockReturnValue(session as never);
    signedIn("main");
  });

  it("hands back the answer while the account is still the one in use", async () => {
    await expect(asAccount(async () => "ok")).resolves.toBe("ok");
  });

  it("sends as the account captured before the first await", async () => {
    let used: Account | undefined;
    await asAccount(async (account) => {
      used = account;
      return "ok";
    });
    expect(used).toEqual({ sessionId: "main", userId: "main", api: session });
  });

  it("drops the answer once another account took over", async () => {
    const answer = asAccount(async () => {
      signedIn("alt");
      return "ok";
    });
    await expect(answer).resolves.toBeUndefined();
  });

  it("drops a refusal once another account took over", async () => {
    const answer = asAccount(async () => {
      signedIn("alt");
      throw new Error("refused");
    });
    await expect(answer).resolves.toBeUndefined();
  });

  it("throws a refusal while the account is still the one in use", async () => {
    await expect(
      asAccount(async () => {
        throw new Error("refused");
      }),
    ).rejects.toThrow("refused");
  });
});
