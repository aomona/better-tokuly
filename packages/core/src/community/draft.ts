import { community } from "@tokuly/api";
import * as v from "valibot";
import { schoolNameRule } from "../profile/rules";
import { communityDescriptionRule, communityNameRule, communityTagsRule, tagsOf } from "./rules";

/**
 * A community as its creation form and its settings page edit it, the same
 * on every app, and what the requests take of it.
 */

const V = community.CommunityVisibility;
const C = community.CommunityCategory;

/** A picture being chosen: unchanged (`undefined`), replaced, or removed (`null`). */
export type ArtDraft = { assetId: string; preview: string } | null | undefined;

/** Everything the creation form and the settings page edit. */
export interface CommunityDraft {
  name: string;
  handle: string;
  description: string;
  category: community.CommunityCategory;
  visibility: community.CommunityVisibility;
  tags: string;
  schoolName: string;
  rules: { title: string; body: string }[];
  questions: string[];
  icon: ArtDraft;
  banner: ArtDraft;
  membersCanInvite: boolean;
  membersCanCreateEvents: boolean;
}

export function emptyDraft(): CommunityDraft {
  return {
    name: "",
    handle: "",
    description: "",
    category: C.CLUB,
    visibility: V.PUBLIC,
    tags: "",
    schoolName: "",
    rules: [],
    questions: [],
    icon: undefined,
    banner: undefined,
    membersCanInvite: true,
    membersCanCreateEvents: false,
  };
}

export function draftOf(c: community.Community): CommunityDraft {
  return {
    name: c.name,
    handle: c.handle,
    description: c.description,
    category: c.category,
    visibility: c.visibility,
    tags: c.tags.map((tag) => `#${tag}`).join(" "),
    schoolName: c.schoolName,
    rules: c.rules.map((rule) => ({ title: rule.title, body: rule.body })),
    questions: [...c.joinQuestions],
    icon: undefined,
    banner: undefined,
    membersCanInvite: c.settings?.membersCanInvite ?? false,
    membersCanCreateEvents: c.settings?.membersCanCreateEvents ?? false,
  };
}

/** The parts of a draft both CreateCommunity and UpdateCommunity take as they are. */
export function draftFields(draft: CommunityDraft) {
  return {
    name: draft.name.trim(),
    handle: draft.handle.trim().toLowerCase(),
    description: draft.description.trim(),
    category: draft.category,
    visibility: draft.visibility,
    schoolName: usesSchool(draft.category) ? draft.schoolName.trim() : "",
    settings: {
      membersCanInvite: draft.membersCanInvite,
      membersCanCreateEvents: draft.membersCanCreateEvents,
    },
  };
}
export const draftTags = (draft: CommunityDraft) => tagsOf(draft.tags);
export const draftRules = (draft: CommunityDraft) =>
  draft.rules.map((rule) => ({ title: rule.title.trim(), body: rule.body.trim() }));
export const draftQuestions = (draft: CommunityDraft) =>
  draft.questions.map((question) => question.trim());

/** Which field a refusal of the server belongs under. */
export const FIELD_OF_REASON = {
  NAME_INVALID: "name",
  HANDLE_INVALID: "handle",
  HANDLE_RESERVED: "handle",
  HANDLE_TAKEN: "handle",
  DESCRIPTION_TOO_LONG: "description",
  TAG_INVALID: "tags",
  TOO_MANY_TAGS: "tags",
  SCHOOL_NAME_INVALID: "schoolName",
} as const;

/** Whether a category names a school (a school's community, a club). */
export const usesSchool = (category: community.CommunityCategory) =>
  category === C.SCHOOL || category === C.CLUB;

/**
 * The first thing wrong with each field a creation form shows, by field
 * (the reason the server would give, for `errors:*`); empty when it can be
 * sent. The handle is checked by the server (`CheckHandle`).
 */
export function draftProblems(
  draft: Pick<CommunityDraft, "name" | "description" | "tags" | "schoolName" | "category">,
): Partial<Record<"name" | "description" | "tags" | "schoolName", string>> {
  const problem = (rule: v.GenericSchema, value: string) => {
    const result = v.safeParse(rule, value);
    return result.success ? undefined : result.issues[0]?.message;
  };
  const found = {
    name: problem(communityNameRule, draft.name),
    description: problem(communityDescriptionRule, draft.description),
    tags: problem(communityTagsRule, draft.tags),
    schoolName: usesSchool(draft.category) ? problem(schoolNameRule, draft.schoolName) : undefined,
  };
  return Object.fromEntries(Object.entries(found).filter(([, reason]) => reason)) as Partial<
    Record<"name" | "description" | "tags" | "schoolName", string>
  >;
}
