/**
 * School logic every app shares: query keys and options, calendar dates and
 * times of day as the API writes them (`YYYY-MM-DD`, minutes after
 * midnight), which classes take place and what changed, the countdowns of
 * classes and exams, "what is due", and the study timer as the server keeps
 * it. The screens, their hooks and the clock offset stay in each app.
 */

export {
  type ChangeDraft,
  changeDraftValid,
  changeKindKey,
  changeKinds,
  changeRequest,
  newChangeDraft,
  periodHasClass,
} from "./changes";
export {
  addDays,
  clock,
  clockInput,
  dayLabel,
  daysBetween,
  fromLocalInput,
  isYmd,
  layoutWeekdays,
  momentLabel,
  mondayOf,
  parseClock,
  parseYmd,
  studyTime,
  timerText,
  toLocalInput,
  WEEKDAYS,
  weekdayOf,
  ymd,
} from "./dates";
export {
  cellName,
  collides,
  ERASER,
  entryColor,
  entryFor,
  type GridEntry,
  isPending,
  type Paint,
  paint,
  pendingEntry,
  type Slot,
  slotKey,
  slots,
} from "./grid";
export { refreshSchool, schoolKeys } from "./keys";
export {
  classColor,
  classStatusKey,
  classWhen,
  currentClass,
  type DueItem,
  dueItems,
  dueLeftOut,
  examCountdown,
  friendNow,
  inkOn,
  lastCheerStillCounts,
  nextSubjectColor,
  SUBJECT_COLORS,
  takesPlace,
  untilText,
  urgencyKey,
} from "./model";
export { type AssignmentPage, loadedAssignments, schoolQueries } from "./queries";
export {
  audienceKey,
  createRoomRequest,
  hostControls,
  memberSeconds,
  newRoomForm,
  otherRooms,
  ROOM_REACTIONS,
  type RoomForm,
  roomFormOf,
  roomFormValid,
  roomReaction,
  roomTimerSeconds,
  updateRoomRequest,
} from "./rooms";
export {
  endedSessions,
  HEATMAP_LEVELS,
  type HeatmapDay,
  type HeatmapWeek,
  heatmapLevel,
  heatmapWeeks,
  type SessionTimes,
  sessionTimesCheck,
  sourceKey,
  subjectShare,
  summaryBars,
} from "./study";
export {
  draftPeriods,
  newTermDraft,
  type PeriodDraft,
  type TermDraft,
  termDraftOf,
  termDraftValid,
  termFields,
  termSeason,
  toPeriodDrafts,
} from "./terms";
export {
  clockOffset,
  isBreak,
  phaseKey,
  replacesSession,
  studiedSecondsAt,
  type TimerView,
  timerAt,
} from "./timer";
