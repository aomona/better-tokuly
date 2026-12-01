import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  AddPollQuestionRequestSchema,
  AddPollQuestionResponseSchema,
  AnswerAudience,
  AnswerQuestionRequestSchema,
  AnswerQuestionResponseSchema,
  AskerAudience,
  AskQuestionRequestSchema,
  AskQuestionResponseSchema,
  BlockSenderRequestSchema,
  BlockSenderResponseSchema,
  BlockSource,
  BuyHintRequestSchema,
  BuyHintResponseSchema,
  ClosePromptRequestSchema,
  ClosePromptResponseSchema,
  CreatePromptRequestSchema,
  CreatePromptResponseSchema,
  DeleteAnswerRequestSchema,
  DeleteAnswerResponseSchema,
  DeletePromptRequestSchema,
  DeletePromptResponseSchema,
  DeleteQuestionRequestSchema,
  DeleteQuestionResponseSchema,
  DeleteResponseRequestSchema,
  DeleteResponseResponseSchema,
  GetBoxRequestSchema,
  GetBoxResponseSchema,
  GetFlameSummaryResponseSchema,
  GetInboxCountsResponseSchema,
  GetPromptRequestSchema,
  GetPromptResponseSchema,
  GetQuestionRequestSchema,
  GetQuestionResponseSchema,
  GetRoundResponseSchema,
  GetSettingsResponseSchema,
  GetTopFlamesResponseSchema,
  HintKind,
  InspectFlameRequestSchema,
  InspectFlameResponseSchema,
  InspectPromptResponseRequestSchema,
  InspectPromptResponseResponseSchema,
  InspectQuestionRequestSchema,
  InspectQuestionResponseSchema,
  ListAnswersRequestSchema,
  ListAnswersResponseSchema,
  ListAskedQuestionsResponseSchema,
  ListFlamesResponseSchema,
  ListFriendPromptsResponseSchema,
  ListInboxRequestSchema,
  ListInboxResponseSchema,
  ListPollQuestionsResponseSchema,
  ListPromptResponsesRequestSchema,
  ListPromptResponsesResponseSchema,
  ListPromptsResponseSchema,
  ListSenderBlocksResponseSchema,
  MarkFlamesSeenRequestSchema,
  MarkFlamesSeenResponseSchema,
  MarkQuestionsReadRequestSchema,
  MarkQuestionsReadResponseSchema,
  MoveQuestionRequestSchema,
  MoveQuestionResponseSchema,
  QuestionFolder,
  ReleaseResponseRequestSchema,
  ReleaseResponseResponseSchema,
  RespondToPromptRequestSchema,
  RespondToPromptResponseSchema,
  RoundState,
  SentState,
  SetPollQuestionEnabledRequestSchema,
  SetPollQuestionEnabledResponseSchema,
  SetResponsePublishedRequestSchema,
  SetResponsePublishedResponseSchema,
  ShufflePollRequestSchema,
  ShufflePollResponseSchema,
  SkipPollRequestSchema,
  SkipPollResponseSchema,
  UnblockSenderRequestSchema,
  UnblockSenderResponseSchema,
  UpdateAnswerRequestSchema,
  UpdateAnswerResponseSchema,
  UpdateSettingsRequestSchema,
  UpdateSettingsResponseSchema,
  VoteRequestSchema,
  VoteResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/ask/v1/ask_pb.ts";
import { SubjectType } from "../../../../../packages/api/src/gen/tokuly/common/v1/common_pb.ts";
import {
  CreateCommentRequestSchema,
  CreateCommentResponseSchema,
  CreateReportRequestSchema,
  CreateReportResponseSchema,
  ListCommentsRequestSchema,
  ListCommentsResponseSchema,
  ReportCategory,
  ReportStatus,
} from "../../../../../packages/api/src/gen/tokuly/engagement/v1/engagement_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { askHandlers, getAskRuntimeSnapshotForTests } from "../features/ask.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { readVault, upsertAccountInVault, writeVault } from "../vault.ts";

function createMemoryStore(initial: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    forget: (k) => {
      map.delete(k);
    },
    has: (k) => map.has(k),
    locked: () => false,
    unlock: async (k) => map.get(k) ?? null,
    protect: async () => {},
    unprotect: async () => {},
    keepKey: async () => {},
    key: async () => null,
  };
}

function createAuthedStore(
  serverUrl: string,
  accountId = "u_me",
  handle = "me",
  token = "tok_ask_test",
): Store {
  const store = createMemoryStore();
  let vault = readVault(store);
  vault = upsertAccountInVault(
    vault,
    serverUrl,
    {
      accountId,
      handle,
      displayName: "Me",
      avatarUrl: "",
      token,
      refreshToken: "ref_ask",
      sessionId: "sess_ask",
      updatedAt: 1000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function assertJsonSafeFlatValue(value: unknown, path = "root"): void {
  expect(typeof value).not.toBe("bigint");
  expect(value).not.toBeUndefined();
  if (Array.isArray(value)) {
    for (let idx = 0; idx < value.length; idx += 1) {
      assertJsonSafeFlatValue(value[idx], `${path}[${idx}]`);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafeFlatValue(v, `${path}.${k}`);
    }
  }
}

describe("ask data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports the complete set of uniquely prefixed askHandlers", () => {
    expect(Object.keys(askHandlers).sort()).toEqual([
      "askAnswerQuestion",
      "askBuyFlameHint",
      "askCreatePrompt",
      "askDeleteAnswer",
      "askInspectItem",
      "askLoadBox",
      "askLoadDetail",
      "askLoadHome",
      "askLoadInbox",
      "askLoadPollBank",
      "askLoadPolls",
      "askManagePollBank",
      "askManagePrompt",
      "askMarkFlamesSeen",
      "askMarkRead",
      "askModerateQuestion",
      "askPostComment",
      "askReportItem",
      "askRespondPrompt",
      "askShufflePoll",
      "askSkipPoll",
      "askSubmitCompliment",
      "askSubmitQuestion",
      "askUnblockSender",
      "askUpdateSettings",
      "askVotePoll",
    ]);
  });

  it("roundtrips QuestionBox, Prompt, Compliment, Engagement, and AskModeration RPCs cleanly", async () => {
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_ask_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/GetSettings") {
          const bytes = toBinary(
            GetSettingsResponseSchema,
            create(GetSettingsResponseSchema, {
              settings: {
                boxOpen: true,
                audience: AskerAudience.FRIENDS,
                boxPrompt: "なんでも聞いて！",
                allowSigned: true,
                allowImages: false,
                mutedWords: ["スパム", "広告"],
                inPolls: true,
                allowHints: true,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/UpdateSettings") {
          const decoded = fromBinary(UpdateSettingsRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              boxOpen: decoded.boxOpen,
              audience: decoded.audience,
              boxPrompt: decoded.boxPrompt,
              allowSigned: decoded.allowSigned,
              allowImages: decoded.allowImages,
              words: decoded.mutedWords?.words ?? [],
              inPolls: decoded.inPolls,
              allowHints: decoded.allowHints,
            },
          });
          const bytes = toBinary(
            UpdateSettingsResponseSchema,
            create(UpdateSettingsResponseSchema, {
              settings: {
                boxOpen: decoded.boxOpen ?? true,
                audience: decoded.audience ?? AskerAudience.FRIENDS,
                boxPrompt: decoded.boxPrompt ?? "",
                allowSigned: decoded.allowSigned ?? true,
                allowImages: decoded.allowImages ?? false,
                mutedWords: decoded.mutedWords?.words ?? [],
                inPolls: decoded.inPolls ?? true,
                allowHints: decoded.allowHints ?? true,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/GetInboxCounts") {
          const bytes = toBinary(
            GetInboxCountsResponseSchema,
            create(GetInboxCountsResponseSchema, {
              counts: { unread: 2, inbox: 3, answered: 5, archived: 1, filtered: 1 },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/ListAnswers") {
          const decoded = fromBinary(ListAnswersRequestSchema, raw);
          calls.push({ path: url.pathname, body: { user: decoded.user } });
          const bytes = toBinary(
            ListAnswersResponseSchema,
            create(ListAnswersResponseSchema, {
              questions: [
                {
                  id: "q_ans_1",
                  owner: { id: "u_me", handle: "me", displayName: "Me" },
                  text: "好きな季節は？",
                  anonymous: true,
                  createdAt: ts,
                  folder: QuestionFolder.ANSWERED,
                  read: true,
                  likeCount: 12,
                  commentCount: 2,
                  path: "/ask/q_ans_1",
                  answer: {
                    text: "春が好きです！",
                    audience: AnswerAudience.PUBLIC,
                    answeredAt: ts,
                  },
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/ListAskedQuestions") {
          const bytes = toBinary(
            ListAskedQuestionsResponseSchema,
            create(ListAskedQuestionsResponseSchema, {
              questions: [
                {
                  id: "q_sent_1",
                  owner: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  text: "週末なにする？",
                  anonymous: true,
                  createdAt: ts,
                  sentByMe: true,
                  sentState: SentState.WAITING,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/GetBox") {
          const decoded = fromBinary(GetBoxRequestSchema, raw);
          calls.push({ path: url.pathname, body: { user: decoded.user } });
          const isPublic = decoded.user === "public_user";
          const bytes = toBinary(
            GetBoxResponseSchema,
            create(GetBoxResponseSchema, {
              box: {
                owner: {
                  id: isPublic ? "u_pub" : "u_alice",
                  handle: decoded.user,
                  displayName: isPublic ? "Public User" : "Alice",
                },
                open: true,
                prompt: "気軽に質問してね！",
                audience: isPublic ? AskerAudience.SIGNED_IN : AskerAudience.FRIENDS,
                allowSigned: true,
                allowImages: false,
                canAsk: true,
                shareUrl: `https://tokuly.example/q/${decoded.user}`,
                answerCount: 4,
                anonymousAvailable: true,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/AskQuestion") {
          const decoded = fromBinary(AskQuestionRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { user: decoded.user, text: decoded.text, signed: decoded.signed },
          });
          const bytes = toBinary(
            AskQuestionResponseSchema,
            create(AskQuestionResponseSchema, {
              question: {
                id: "q_created_1",
                text: decoded.text,
                anonymous: !decoded.signed,
                sentByMe: true,
                sentState: SentState.WAITING,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/ListInbox") {
          const decoded = fromBinary(ListInboxRequestSchema, raw);
          calls.push({ path: url.pathname, body: { folder: decoded.folder } });
          const bytes = toBinary(
            ListInboxResponseSchema,
            create(ListInboxResponseSchema, {
              questions: [
                {
                  id: "q_in_1",
                  owner: { id: "u_me", handle: "me", displayName: "Me" },
                  text: "おすすめのカフェ教えて",
                  anonymous: true,
                  createdAt: ts,
                  folder: decoded.folder,
                  read: false,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/ListSenderBlocks") {
          const bytes = toBinary(
            ListSenderBlocksResponseSchema,
            create(ListSenderBlocksResponseSchema, {
              blocks: [
                {
                  id: "blk_1",
                  source: BlockSource.QUESTION,
                  preview: "変な質問",
                  createdAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead") {
          const decoded = fromBinary(MarkQuestionsReadRequestSchema, raw);
          calls.push({ path: url.pathname, body: { all: decoded.all } });
          const bytes = toBinary(
            MarkQuestionsReadResponseSchema,
            create(MarkQuestionsReadResponseSchema, {
              counts: { unread: 0, inbox: 3, answered: 5, archived: 1, filtered: 1 },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/AnswerQuestion") {
          const decoded = fromBinary(AnswerQuestionRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              questionId: decoded.questionId,
              text: decoded.text,
              audience: decoded.audience,
            },
          });
          const bytes = toBinary(
            AnswerQuestionResponseSchema,
            create(AnswerQuestionResponseSchema, {
              question: {
                id: decoded.questionId,
                text: "おすすめのカフェ教えて",
                answer: { text: decoded.text, audience: decoded.audience, answeredAt: ts },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/UpdateAnswer") {
          const decoded = fromBinary(UpdateAnswerRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { questionId: decoded.questionId, text: decoded.text },
          });
          const bytes = toBinary(
            UpdateAnswerResponseSchema,
            create(UpdateAnswerResponseSchema, {
              question: {
                id: decoded.questionId,
                answer: {
                  text: decoded.text ?? "",
                  audience: decoded.audience ?? AnswerAudience.FRIENDS,
                  answeredAt: ts,
                  editedAt: ts,
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/DeleteAnswer") {
          const decoded = fromBinary(DeleteAnswerRequestSchema, raw);
          calls.push({ path: url.pathname, body: { questionId: decoded.questionId } });
          const bytes = toBinary(
            DeleteAnswerResponseSchema,
            create(DeleteAnswerResponseSchema, {
              question: { id: decoded.questionId, folder: QuestionFolder.INBOX },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/MoveQuestion") {
          const decoded = fromBinary(MoveQuestionRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { questionId: decoded.questionId, folder: decoded.folder },
          });
          const bytes = toBinary(
            MoveQuestionResponseSchema,
            create(MoveQuestionResponseSchema, {
              question: { id: decoded.questionId, folder: decoded.folder },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/DeleteQuestion") {
          const decoded = fromBinary(DeleteQuestionRequestSchema, raw);
          calls.push({ path: url.pathname, body: { questionId: decoded.questionId } });
          return new Response(
            toBinary(
              DeleteQuestionResponseSchema,
              create(DeleteQuestionResponseSchema, {}),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/BlockSender") {
          const decoded = fromBinary(BlockSenderRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { case: decoded.target.case, value: decoded.target.value },
          });
          const bytes = toBinary(
            BlockSenderResponseSchema,
            create(BlockSenderResponseSchema, {
              block: { id: "blk_new", source: BlockSource.QUESTION, preview: "spam" },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/UnblockSender") {
          const decoded = fromBinary(UnblockSenderRequestSchema, raw);
          calls.push({ path: url.pathname, body: { blockId: decoded.blockId } });
          return new Response(
            toBinary(UnblockSenderResponseSchema, create(UnblockSenderResponseSchema, {})).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/GetQuestion") {
          const decoded = fromBinary(GetQuestionRequestSchema, raw);
          const bytes = toBinary(
            GetQuestionResponseSchema,
            create(GetQuestionResponseSchema, {
              question: {
                id: decoded.questionId,
                owner: { id: "u_me", handle: "me", displayName: "Me" },
                text: "好きな季節は？",
                anonymous: true,
                createdAt: ts,
                likeCount: 12,
                commentCount: 1,
                answer: {
                  text: "春が好きです！",
                  audience: AnswerAudience.FRIENDS,
                  answeredAt: ts,
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/ListFriendPrompts") {
          const bytes = toBinary(
            ListFriendPromptsResponseSchema,
            create(ListFriendPromptsResponseSchema, {
              prompts: [
                {
                  id: "pr_1",
                  owner: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  text: "私の第一印象は？",
                  emoji: "🌸",
                  open: true,
                  publishedCount: 3,
                  canRespond: true,
                  anonymousAvailable: true,
                  createdAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/ListPrompts") {
          const bytes = toBinary(
            ListPromptsResponseSchema,
            create(ListPromptsResponseSchema, {
              prompts: [
                {
                  id: "pr_mine",
                  owner: { id: "u_me", handle: "me", displayName: "Me" },
                  text: "似合いそうな色は？",
                  emoji: "🎨",
                  open: true,
                  responseCount: 2,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/CreatePrompt") {
          const decoded = fromBinary(CreatePromptRequestSchema, raw);
          calls.push({ path: url.pathname, body: { text: decoded.text, emoji: decoded.emoji } });
          const bytes = toBinary(
            CreatePromptResponseSchema,
            create(CreatePromptResponseSchema, {
              prompt: { id: "pr_new", text: decoded.text, emoji: decoded.emoji, open: true },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/RespondToPrompt") {
          const decoded = fromBinary(RespondToPromptRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { promptId: decoded.promptId, text: decoded.text, signed: decoded.signed },
          });
          const bytes = toBinary(
            RespondToPromptResponseSchema,
            create(RespondToPromptResponseSchema, {
              response: {
                id: "presp_new",
                promptId: decoded.promptId,
                text: decoded.text,
                anonymous: !decoded.signed,
                sentByMe: true,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/GetPrompt") {
          const decoded = fromBinary(GetPromptRequestSchema, raw);
          const bytes = toBinary(
            GetPromptResponseSchema,
            create(GetPromptResponseSchema, {
              prompt: {
                id: decoded.promptId,
                owner: { id: "u_me", handle: "me", displayName: "Me" },
                text: "似合いそうな色は？",
                emoji: "🎨",
                open: true,
                publishedCount: 1,
                responseCount: 1,
              },
              responses: [
                {
                  id: "presp_1",
                  promptId: decoded.promptId,
                  text: "パステルブルー！",
                  anonymous: true,
                  published: true,
                  createdAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/ListPromptResponses") {
          const decoded = fromBinary(ListPromptResponsesRequestSchema, raw);
          const bytes = toBinary(
            ListPromptResponsesResponseSchema,
            create(ListPromptResponsesResponseSchema, {
              responses: [
                {
                  id: "presp_1",
                  promptId: decoded.promptId,
                  text: "パステルブルー！",
                  anonymous: true,
                  published: true,
                  createdAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/SetResponsePublished") {
          const decoded = fromBinary(SetResponsePublishedRequestSchema, raw);
          const bytes = toBinary(
            SetResponsePublishedResponseSchema,
            create(SetResponsePublishedResponseSchema, {
              response: { id: decoded.responseId, published: decoded.published },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/ReleaseResponse") {
          const decoded = fromBinary(ReleaseResponseRequestSchema, raw);
          return new Response(
            toBinary(
              ReleaseResponseResponseSchema,
              create(ReleaseResponseResponseSchema, { response: { id: decoded.responseId } }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/DeleteResponse") {
          const decoded = fromBinary(DeleteResponseRequestSchema, raw);
          calls.push({ path: url.pathname, body: { responseId: decoded.responseId } });
          return new Response(
            toBinary(
              DeleteResponseResponseSchema,
              create(DeleteResponseResponseSchema, {}),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/ClosePrompt") {
          const decoded = fromBinary(ClosePromptRequestSchema, raw);
          return new Response(
            toBinary(
              ClosePromptResponseSchema,
              create(ClosePromptResponseSchema, { prompt: { id: decoded.promptId, open: false } }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.PromptService/DeletePrompt") {
          const decoded = fromBinary(DeletePromptRequestSchema, raw);
          calls.push({ path: url.pathname, body: { promptId: decoded.promptId } });
          return new Response(
            toBinary(DeletePromptResponseSchema, create(DeletePromptResponseSchema, {})).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/GetRound") {
          const bytes = toBinary(
            GetRoundResponseSchema,
            create(GetRoundResponseSchema, {
              round: {
                id: "rnd_1",
                state: RoundState.ACTIVE,
                pollCount: 12,
                answeredCount: 2,
                rewardCoins: 0n,
                poll: {
                  id: "poll_1",
                  position: 3,
                  shufflesLeft: 2,
                  question: {
                    id: "pq_1",
                    emoji: "✨",
                    text: { ja: "いつも笑顔が素敵なのは？", en: "Always smiling?" },
                  },
                  choices: [
                    { id: "u_alice", handle: "alice", displayName: "Alice" },
                    { id: "u_bob", handle: "bob", displayName: "Bob" },
                    { id: "u_carol", handle: "carol", displayName: "Carol" },
                    { id: "u_dave", handle: "dave", displayName: "Dave" },
                  ],
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/Vote") {
          const decoded = fromBinary(VoteRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { pollId: decoded.pollId, userId: decoded.userId },
          });
          const bytes = toBinary(
            VoteResponseSchema,
            create(VoteResponseSchema, {
              round: {
                id: "rnd_1",
                state: RoundState.COOLDOWN,
                pollCount: 12,
                answeredCount: 12,
                rewardCoins: 50n,
                nextRoundAt: ts,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/ShufflePoll") {
          const decoded = fromBinary(ShufflePollRequestSchema, raw);
          calls.push({ path: url.pathname, body: { pollId: decoded.pollId } });
          return new Response(
            toBinary(
              ShufflePollResponseSchema,
              create(ShufflePollResponseSchema, {
                round: {
                  id: "rnd_1",
                  state: RoundState.ACTIVE,
                  poll: { id: decoded.pollId, shufflesLeft: 1, choices: [] },
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/SkipPoll") {
          const decoded = fromBinary(SkipPollRequestSchema, raw);
          calls.push({ path: url.pathname, body: { pollId: decoded.pollId } });
          return new Response(
            toBinary(
              SkipPollResponseSchema,
              create(SkipPollResponseSchema, {
                round: { id: "rnd_1", state: RoundState.ACTIVE, poll: { id: "poll_2" } },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/GetFlameSummary") {
          return new Response(
            toBinary(
              GetFlameSummaryResponseSchema,
              create(GetFlameSummaryResponseSchema, {
                summary: { total: 8, unseen: 1, thisWeek: 3, topQuestions: [] },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/ListFlames") {
          return new Response(
            toBinary(
              ListFlamesResponseSchema,
              create(ListFlamesResponseSchema, {
                flames: [
                  {
                    id: "fl_1",
                    seen: false,
                    createdAt: ts,
                    nextHintPrice: 25n,
                    question: { id: "pq_1", emoji: "🔥", text: { ja: "頼りになる人は？", en: "" } },
                    hints: [
                      {
                        kind: HintKind.INITIAL,
                        text: { ja: "名前の最初の文字は「A」", en: "Starts with A" },
                        value: "A",
                      },
                    ],
                  },
                ],
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/GetTopFlames") {
          return new Response(
            toBinary(
              GetTopFlamesResponseSchema,
              create(GetTopFlamesResponseSchema, {
                myCount: 3,
                entries: [
                  {
                    rank: 1,
                    count: 5,
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  },
                ],
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/MarkFlamesSeen") {
          const decoded = fromBinary(MarkFlamesSeenRequestSchema, raw);
          calls.push({ path: url.pathname, body: { all: decoded.all } });
          return new Response(
            toBinary(
              MarkFlamesSeenResponseSchema,
              create(MarkFlamesSeenResponseSchema, { unseen: 0 }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.ComplimentService/BuyHint") {
          const decoded = fromBinary(BuyHintRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { flameId: decoded.flameId, idempotencyKey: decoded.idempotencyKey },
          });
          return new Response(
            toBinary(
              BuyHintResponseSchema,
              create(BuyHintResponseSchema, {
                coinsSpent: 25n,
                hint: {
                  kind: HintKind.SCHOOL,
                  text: { ja: "同じ学校の人かも", en: "Same school" },
                  value: "青葉高校",
                },
                flame: {
                  id: decoded.flameId,
                  seen: true,
                  nextHintPrice: 0n,
                  question: { id: "pq_1", emoji: "🔥", text: { ja: "頼りになる人は？", en: "" } },
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/ListComments") {
          const decoded = fromBinary(ListCommentsRequestSchema, raw);
          expect(decoded.subject?.type).toBe(SubjectType.QUESTION);
          return new Response(
            toBinary(
              ListCommentsResponseSchema,
              create(ListCommentsResponseSchema, {
                comments: [
                  {
                    id: "cm_1",
                    text: "わかります！",
                    likeCount: 3n,
                    createdAt: ts,
                    author: { user: { id: "u_bob", handle: "bob", displayName: "Bob" } },
                  },
                ],
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/CreateComment") {
          const decoded = fromBinary(CreateCommentRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { subjectId: decoded.subject?.id, text: decoded.text },
          });
          return new Response(
            toBinary(
              CreateCommentResponseSchema,
              create(CreateCommentResponseSchema, {
                comment: { id: "cm_new", text: decoded.text },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.ReportService/CreateReport") {
          const decoded = fromBinary(CreateReportRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              subjectType: decoded.subject?.type,
              subjectId: decoded.subject?.id,
              category: decoded.category,
              text: decoded.text,
            },
          });
          return new Response(
            toBinary(
              CreateReportResponseSchema,
              create(CreateReportResponseSchema, {
                report: { id: "rep_1", status: ReportStatus.SUBMITTED },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.AskModerationService/InspectQuestion") {
          const decoded = fromBinary(InspectQuestionRequestSchema, raw);
          expect(decoded.questionId.length).toBeGreaterThan(0);
          return new Response(
            toBinary(
              InspectQuestionResponseSchema,
              create(InspectQuestionResponseSchema, {
                text: "検査対象",
                record: {
                  sender: { id: "u_bad", handle: "bad_user", displayName: "Bad" },
                  recipient: { id: "u_other", handle: "other", displayName: "Other" },
                  signed: false,
                  dropped: false,
                  senderBanned: false,
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.AskModerationService/InspectPromptResponse") {
          const decoded = fromBinary(InspectPromptResponseRequestSchema, raw);
          return new Response(
            toBinary(
              InspectPromptResponseResponseSchema,
              create(InspectPromptResponseResponseSchema, {
                text: `resp_${decoded.responseId}`,
                record: {
                  sender: { id: "u_bad", handle: "bad_user", displayName: "Bad" },
                  signed: true,
                  dropped: false,
                  senderBanned: false,
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.AskModerationService/InspectFlame") {
          const decoded = fromBinary(InspectFlameRequestSchema, raw);
          return new Response(
            toBinary(
              InspectFlameResponseSchema,
              create(InspectFlameResponseSchema, {
                question: {
                  id: decoded.flameId,
                  text: { ja: "素敵な人", en: "Nice" },
                  emoji: "🔥",
                },
                record: {
                  sender: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  signed: false,
                  dropped: true,
                  senderBanned: false,
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.AskModerationService/ListPollQuestions") {
          return new Response(
            toBinary(
              ListPollQuestionsResponseSchema,
              create(ListPollQuestionsResponseSchema, {
                questions: [
                  {
                    question: {
                      id: "pq_1",
                      text: { ja: "笑顔が素敵", en: "Great smile" },
                      emoji: "😊",
                    },
                    enabled: true,
                    builtIn: true,
                    useCount: 42n,
                  },
                ],
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.AskModerationService/AddPollQuestion") {
          const decoded = fromBinary(AddPollQuestionRequestSchema, raw);
          return new Response(
            toBinary(
              AddPollQuestionResponseSchema,
              create(AddPollQuestionResponseSchema, {
                question: {
                  question: { id: "pq_new", text: decoded.text, emoji: decoded.emoji },
                  enabled: true,
                  builtIn: false,
                  useCount: 0n,
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        if (url.pathname === "/tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled") {
          const decoded = fromBinary(SetPollQuestionEnabledRequestSchema, raw);
          return new Response(
            toBinary(
              SetPollQuestionEnabledResponseSchema,
              create(SetPollQuestionEnabledResponseSchema, {
                question: {
                  question: {
                    id: decoded.questionId,
                    text: { ja: "テスト", en: "Test" },
                    emoji: "✨",
                  },
                  enabled: decoded.enabled,
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }

        return new Response("not found", { status: 404 });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      // 1. askLoadHome
      const home = await askHandlers.askLoadHome([1, false, ""], store);
      assertJsonSafeFlatValue(home);
      expect(home.error).toBe("");
      expect(home.myHandle).toBe("me");
      expect(home.settings.boxOpen).toBe(true);
      expect(home.settings.mutedWordsCsv).toBe("スパム, 広告");
      expect(home.counts.unread).toBe(2);
      expect(home.qaFeed).toHaveLength(1);
      expect(home.qaFeed[0]?.answerText).toBe("春が好きです！");
      expect(home.friendPrompts).toHaveLength(1);
      expect(home.pollRound.state).toBe("active");
      expect(home.pollRound.choices).toHaveLength(4);
      expect(home.flames).toHaveLength(1);
      expect(home.flames[0]?.nextHintPrice).toBe(25);
      expect(home.topFlames[0]?.count).toBe(5);

      // 2. askLoadBox + askSubmitQuestion + askSubmitCompliment
      const box = await askHandlers.askLoadBox(["@alice", 1, false], store);
      assertJsonSafeFlatValue(box);
      expect(box.found).toBe(true);
      expect(box.audience).toBe("friends");
      expect(box.anonymousAvailable).toBe(true);

      const qSub = await askHandlers.askSubmitQuestion(
        ["@alice", "おすすめの映画ある？", "hobby", true, false, "friends"],
        store,
      );
      expect(qSub).toEqual({
        ok: true,
        id: "q_created_1",
        status: "sent",
        message: "匿名で質問を送りました！",
        error: "",
      });
      expect(calls.at(-1)?.body).toEqual({
        user: "alice",
        text: "【趣味】 おすすめの映画ある？",
        signed: false,
      });

      const compNote = await askHandlers.askSubmitCompliment(
        ["alice", "いつも優しいね！", "compliment", false, false, "friends"],
        store,
      );
      expect(compNote.ok).toBe(true);
      expect(calls.at(-1)?.body).toEqual({
        user: "alice",
        text: "【ほめことば】 いつも優しいね！",
        signed: true,
      });

      // 3. Poll round actions + buy hint + mark flames seen
      const voteRes = await askHandlers.askVotePoll(["poll_1", "u_alice"], store);
      assertJsonSafeFlatValue(voteRes);
      expect(voteRes.ok).toBe(true);
      expect(voteRes.round.rewardCoins).toBe(50);

      const shufRes = await askHandlers.askShufflePoll(["poll_1"], store);
      expect(shufRes.ok).toBe(true);
      const skipRes = await askHandlers.askSkipPoll(["poll_1"], store);
      expect(skipRes.ok).toBe(true);

      const hintRes = await askHandlers.askBuyFlameHint(["fl_1", 123456], store);
      assertJsonSafeFlatValue(hintRes);
      expect(hintRes.ok).toBe(true);
      expect(hintRes.coinsSpent).toBe(25);
      expect(hintRes.hintText).toBe("同じ学校の人かも");

      const seenRes = await askHandlers.askMarkFlamesSeen([true], store);
      expect(seenRes.ok).toBe(true);

      const pollsData = await askHandlers.askLoadPolls([1, false], store);
      assertJsonSafeFlatValue(pollsData);
      expect(pollsData.total).toBe(8);

      // 4. Inbox, answer, edit, deleteAnswer, moderate, unblock, settings
      const inbox = await askHandlers.askLoadInbox([1, "inbox", false], store);
      assertJsonSafeFlatValue(inbox);
      expect(inbox.questions).toHaveLength(1);
      expect(inbox.blocks).toHaveLength(1);

      const markReadRes = await askHandlers.askMarkRead(["", true], store);
      expect(markReadRes.ok).toBe(true);

      const ansRes = await askHandlers.askAnswerQuestion(
        ["q_in_1", "駅前の喫茶店がおすすめ！", "public", false, false],
        store,
      );
      expect(ansRes.ok).toBe(true);
      const editAnsRes = await askHandlers.askAnswerQuestion(
        ["q_in_1", "やっぱり2丁目のカフェ！", "friends", true, false],
        store,
      );
      expect(editAnsRes.ok).toBe(true);
      const delAnsRes = await askHandlers.askDeleteAnswer(["q_in_1"], store);
      expect(delAnsRes.ok).toBe(true);

      const archRes = await askHandlers.askModerateQuestion(["archive", "q_in_1"], store);
      expect(archRes.status).toBe("archived");
      const blockRes = await askHandlers.askModerateQuestion(["block_sender", "q_in_1"], store);
      expect(blockRes.status).toBe("blocked");
      const unblockRes = await askHandlers.askUnblockSender(["blk_1"], store);
      expect(unblockRes.ok).toBe(true);
      const delQRes = await askHandlers.askModerateQuestion(["delete", "q_in_1"], store);
      expect(delQRes.status).toBe("deleted");

      const setRes = await askHandlers.askUpdateSettings(
        [true, "signed_in", "なんでも聞いてね", true, false, "ng1, ng2", true, true, false],
        store,
      );
      expect(setRes.ok).toBe(true);

      // 5. Detail + comments + report + prompt management + moderation service
      const qDetail = await askHandlers.askLoadDetail(["q_ans_1", 1, false], store);
      assertJsonSafeFlatValue(qDetail);
      expect(qDetail.found).toBe(true);
      expect(qDetail.kind).toBe("question");
      expect(qDetail.comments).toHaveLength(1);

      const cmRes = await askHandlers.askPostComment(["q_ans_1", "素敵！", false], store);
      expect(cmRes.ok).toBe(true);

      const repRes = await askHandlers.askReportItem(["q_ans_1", "harassment", "迷惑行為"], store);
      expect(repRes.ok).toBe(true);
      expect(calls.at(-1)?.body).toEqual({
        subjectType: SubjectType.QUESTION,
        subjectId: "q_ans_1",
        category: ReportCategory.HARASSMENT,
        text: "迷惑行為",
      });

      const prDetail = await askHandlers.askLoadDetail(["prompt:pr_mine", 1, false], store);
      assertJsonSafeFlatValue(prDetail);
      expect(prDetail.kind).toBe("prompt");
      expect(prDetail.promptResponses).toHaveLength(1);

      const flDetail = await askHandlers.askLoadDetail(["flame:fl_1", 1, false], store);
      assertJsonSafeFlatValue(flDetail);
      expect(flDetail.kind).toBe("flame");
      expect(flDetail.flame.id).toBe("fl_1");

      const prCreate = await askHandlers.askCreatePrompt(
        ["好きな音楽は？", "🎵", 3600, false],
        store,
      );
      expect(prCreate.ok).toBe(true);
      const prResp = await askHandlers.askRespondPrompt(
        ["pr_1", "優しいところ！", true, false],
        store,
      );
      expect(prResp.ok).toBe(true);
      expect((await askHandlers.askManagePrompt(["publish", "presp_1"], store)).ok).toBe(true);
      expect((await askHandlers.askManagePrompt(["release", "presp_1"], store)).ok).toBe(true);
      expect((await askHandlers.askManagePrompt(["delete_response", "presp_1"], store)).ok).toBe(
        true,
      );
      expect((await askHandlers.askManagePrompt(["close", "pr_mine"], store)).ok).toBe(true);
      expect((await askHandlers.askManagePrompt(["delete", "pr_mine"], store)).ok).toBe(true);

      const inspQ = await askHandlers.askInspectItem(["question", "q_in_1"], store);
      expect(inspQ.ok).toBe(true);
      expect(inspQ.senderHandle).toBe("bad_user");
      const inspF = await askHandlers.askInspectItem(["flame", "fl_1"], store);
      expect(inspF.ok).toBe(true);
      expect(inspF.dropped).toBe(true);

      const bank = await askHandlers.askLoadPollBank([1], store);
      assertJsonSafeFlatValue(bank);
      expect(bank.questions).toHaveLength(1);
      expect(bank.questions[0]?.useCount).toBe(42);
      const addBank = await askHandlers.askManagePollBank(
        ["add", "🌟", "ムードメーカー", "Mood maker", true],
        store,
      );
      expect(addBank.ok).toBe(true);
      const toggleBank = await askHandlers.askManagePollBank(
        ["toggle", "pq_1", "", "", false],
        store,
      );
      expect(toggleBank.ok).toBe(true);

      // Verify runtime snapshot & runForget
      const snap = getAskRuntimeSnapshotForTests();
      expect(snap.accountId).toBe("u_me");
      expect(snap.reportedQuestionIds).toContain("q_ans_1");
      expect(snap.blockedQuestionIds).toContain("q_in_1");

      runForget();
      expect(getAskRuntimeSnapshotForTests()).toEqual({
        accountId: "",
        unreadCount: 0,
        unseenFlames: 0,
        boxOpen: false,
        boxAudience: "friends",
        mutedWords: [],
        reportedQuestionIds: [],
        blockedQuestionIds: [],
        hintSeq: 0,
      });
    } finally {
      server.stop(true);
    }
  });

  it("enforces isMinor safety rules strictly across settings, box checks, questions, answers, and prompts", async () => {
    let rpcCalled = false;
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/GetBox") {
          return new Response(
            toBinary(
              GetBoxResponseSchema,
              create(GetBoxResponseSchema, {
                box: {
                  owner: { id: "u_pub", handle: "public_user", displayName: "Public" },
                  open: true,
                  prompt: "だれでもどうぞ",
                  audience: AskerAudience.SIGNED_IN,
                  allowSigned: true,
                  allowImages: true,
                  canAsk: true,
                  anonymousAvailable: true,
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }
        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/ListAnswers") {
          return new Response(
            toBinary(ListAnswersResponseSchema, create(ListAnswersResponseSchema, {})).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }
        rpcCalled = true;
        return new Response("unexpected", { status: 500 });
      },
    });

    try {
      const store = createAuthedStore(`http://127.0.0.1:${server.port}`);

      // 1. Minor cannot set box audience to "signed_in" (strangers) or enable images
      const badAudience = await askHandlers.askUpdateSettings(
        [true, "signed_in", "hello", true, false, "", true, true, true],
        store,
      );
      expect(badAudience.ok).toBe(false);
      expect(badAudience.error).toContain("ともだちだけ");
      expect(rpcCalled).toBe(false);

      const badImages = await askHandlers.askUpdateSettings(
        [true, "friends", "hello", true, true, "", true, true, true],
        store,
      );
      expect(badImages.ok).toBe(false);
      expect(badImages.error).toContain("画像添付");
      expect(rpcCalled).toBe(false);

      // 2. Minor inspecting a signed_in (stranger) box marks anonymous as restricted
      const pubBox = await askHandlers.askLoadBox(["public_user", 1, true], store);
      assertJsonSafeFlatValue(pubBox);
      expect(pubBox.found).toBe(true);
      expect(pubBox.minorAnonymousRestricted).toBe(true);
      expect(pubBox.anonymousAvailable).toBe(false);

      // 3. Minor submitting anonymous question to signed_in box or with external URL is blocked before RPC
      const anonStranger = await askHandlers.askSubmitQuestion(
        ["public_user", "こんにちは", "general", true, true, "signed_in"],
        store,
      );
      expect(anonStranger.ok).toBe(false);
      expect(anonStranger.error).toContain("匿名");
      expect(rpcCalled).toBe(false);

      const urlInQuestion = await askHandlers.askSubmitQuestion(
        ["alice", "ここ見て https://evil.example", "general", false, true, "friends"],
        store,
      );
      expect(urlInQuestion.ok).toBe(false);
      expect(urlInQuestion.error).toContain("外部URL");
      expect(rpcCalled).toBe(false);

      // 4. Minor answering a question cannot pick "public" audience
      const publicAns = await askHandlers.askAnswerQuestion(
        ["q_1", "ありがとう！", "public", false, true],
        store,
      );
      expect(publicAns.ok).toBe(false);
      expect(publicAns.error).toContain("ともだち");
      expect(rpcCalled).toBe(false);

      // 5. Minor cannot include external URLs in prompts or prompt responses
      const urlPrompt = await askHandlers.askCreatePrompt(
        ["https://example.com 見て", "💭", 3600, true],
        store,
      );
      expect(urlPrompt.ok).toBe(false);
      expect(rpcCalled).toBe(false);
    } finally {
      server.stop(true);
    }
  });

  it("handles unauthenticated stores, partial getRound failures, localized errors, and bake errors cleanly", async () => {
    const emptyStore = createMemoryStore();
    const unauthHome = await askHandlers.askLoadHome([1, false, ""], emptyStore);
    assertJsonSafeFlatValue(unauthHome);
    expect(unauthHome.error.length).toBeGreaterThan(0);

    const unauthInbox = await askHandlers.askLoadInbox([1, "inbox", false], emptyStore);
    expect(unauthInbox.error.length).toBeGreaterThan(0);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/GetSettings") {
          return new Response(
            toBinary(
              GetSettingsResponseSchema,
              create(GetSettingsResponseSchema, { settings: { boxOpen: false } }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }
        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/GetInboxCounts") {
          return new Response(
            toBinary(
              GetInboxCountsResponseSchema,
              create(GetInboxCountsResponseSchema, {}),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }
        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/ListAnswers") {
          return new Response(
            toBinary(ListAnswersResponseSchema, create(ListAnswersResponseSchema, {})).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }
        if (url.pathname === "/tokuly.ask.v1.ComplimentService/GetRound") {
          return new Response(
            JSON.stringify({ code: "failed_precondition", message: "NOT_ENOUGH_FRIENDS" }),
            {
              status: 412,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "NOT_ENOUGH_FRIENDS",
              },
            },
          );
        }
        if (url.pathname === "/tokuly.ask.v1.QuestionBoxService/AskQuestion") {
          return new Response(
            JSON.stringify({ code: "failed_precondition", message: "BOX_CLOSED" }),
            {
              status: 412,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "BOX_CLOSED",
              },
            },
          );
        }
        if (url.pathname === "/tokuly.ask.v1.ComplimentService/BuyHint") {
          return new Response(
            JSON.stringify({ code: "failed_precondition", message: "INSUFFICIENT_COINS" }),
            {
              status: 412,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "INSUFFICIENT_COINS",
              },
            },
          );
        }
        return new Response(JSON.stringify({ code: "not_found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      },
    });

    try {
      const store = createAuthedStore(`http://127.0.0.1:${server.port}`);

      // Partial failure of GetRound (NOT_ENOUGH_FRIENDS) does NOT crash askLoadHome
      const home = await askHandlers.askLoadHome([1, false, ""], store);
      assertJsonSafeFlatValue(home);
      expect(home.error).toBe("");
      expect(home.pollRound.state).toBe("unavailable");
      expect(home.pollRound.error).toContain("4人以上");

      // Localized Tokuly errors
      const closedRes = await askHandlers.askSubmitQuestion(
        ["alice", "質問です", "general", true, false, "friends"],
        store,
      );
      expect(closedRes.ok).toBe(false);
      expect(closedRes.error).toBe("この質問箱は現在お休み中です。");

      const poorRes = await askHandlers.askBuyFlameHint(["fl_1", 100], store);
      expect(poorRes.ok).toBe(false);
      expect(poorRes.error).toBe("コインが不足しています。");
    } finally {
      server.stop(true);
    }

    // Bake errors must be rethrown
    const bakeStore = createAuthedStore("http://127.0.0.1:9");
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw Object.assign(new Error("bake boundary"), { code: "bake" });
    }) as unknown as typeof fetch;

    try {
      await expect(askHandlers.askLoadHome([1, false, ""], bakeStore)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(askHandlers.askLoadInbox([1, "inbox", false], bakeStore)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(askHandlers.askLoadDetail(["q_1", 1, false], bakeStore)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        askHandlers.askSubmitQuestion(["alice", "hello", "general", true, false], bakeStore),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(askHandlers.askReportItem(["q_1", "spam", ""], bakeStore)).rejects.toMatchObject(
        { code: "bake" },
      );
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
