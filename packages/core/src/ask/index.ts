/**
 * Question-box logic every app shares: query keys of the ask domain, query
 * options of the box, the inbox and the Q&A page, cache edits after a move
 * or an answer, what a pushed `AskEvent` changes, the limits and the share
 * links; compliment polls (`./polls`) and flames (`./flames`). Prompts and
 * the share card stay in the web app until another app has them.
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
export { boxQueries, PAGE_SIZE } from "./queries";
