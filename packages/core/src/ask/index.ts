/**
 * Question-box logic every app shares: query keys of the ask domain, query
 * options of the box, the inbox and the Q&A page, cache edits after a move
 * or an answer, what a pushed `AskEvent` changes, the limits and the share
 * links; compliment polls (`./polls`), flames (`./flames`) and prompts
 * (`./prompts`). The share card stays in the web app.
 */

/** A text the server sends in both languages (a poll's question), in the app's. */
export { localized } from "../quest/text";
export {
  addToInbox,
  applyAskEvent,
  dropFromInbox,
  refreshAnswers,
  refreshInbox,
  rememberCounts,
} from "./cache";
export { flameQueries, hintShortfall, rememberFlame } from "./flames";
export { askKeys } from "./keys";
export {
  ANSWER_MAX,
  answerShareUrl,
  boxShareUrl,
  charCount,
  hasEngagement,
  QUESTION_MAX,
  questionSubject,
  signature,
} from "./model";
export {
  complimentQueries,
  countdownClock,
  PICK_HOLD_MS,
  roundFinished,
  roundOpensAt,
  STILL_COOLING_MS,
  stillCooling,
} from "./polls";
export {
  PROMPT_DURATIONS,
  PROMPT_MAX,
  type PromptDuration,
  promptQueries,
  promptTimeLeft,
  RESPONSE_FILTERS,
  type ResponseTab,
  refreshPrompt,
  responseTabs,
} from "./prompts";
export { boxQueries, PAGE_SIZE } from "./queries";
