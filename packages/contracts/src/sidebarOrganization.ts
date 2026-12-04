import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

import { TrimmedNonEmptyString } from "./baseSchemas.ts";
import { ThreadTag } from "./threadTags.ts";

export const SidebarFilterTagMode = Schema.Literals(["any", "all"]);
export type SidebarFilterTagMode = typeof SidebarFilterTagMode.Type;

export const SidebarFilter = Schema.Struct({
  projectIds: Schema.Array(TrimmedNonEmptyString).pipe(
    Schema.withDecodingDefault(Effect.succeed([])),
  ),
  includeTags: Schema.Array(ThreadTag).pipe(Schema.withDecodingDefault(Effect.succeed([]))),
  includeTagsMode: SidebarFilterTagMode.pipe(
    Schema.withDecodingDefault(Effect.succeed("any" as const)),
  ),
  excludeTags: Schema.Array(ThreadTag).pipe(Schema.withDecodingDefault(Effect.succeed([]))),
});
export type SidebarFilter = typeof SidebarFilter.Type;

export const EMPTY_SIDEBAR_FILTER: SidebarFilter = {
  projectIds: [],
  includeTags: [],
  includeTagsMode: "any",
  excludeTags: [],
};

export const SidebarSpace = Schema.Struct({
  id: TrimmedNonEmptyString,
  name: TrimmedNonEmptyString,
  emoji: TrimmedNonEmptyString,
  filter: SidebarFilter.pipe(Schema.withDecodingDefault(Effect.succeed(EMPTY_SIDEBAR_FILTER))),
  order: Schema.Number.pipe(Schema.withDecodingDefault(Effect.succeed(0))),
});
export type SidebarSpace = typeof SidebarSpace.Type;

export const SidebarThreadGroup = Schema.Struct({
  id: TrimmedNonEmptyString,
  name: Schema.optional(TrimmedNonEmptyString),
  color: Schema.optional(TrimmedNonEmptyString),
  threadIds: Schema.Array(TrimmedNonEmptyString).pipe(
    Schema.withDecodingDefault(Effect.succeed([])),
  ),
  primaryThreadId: Schema.optional(Schema.NullOr(TrimmedNonEmptyString)),
  tags: Schema.Array(ThreadTag).pipe(Schema.withDecodingDefault(Effect.succeed([]))),
});
export type SidebarThreadGroup = typeof SidebarThreadGroup.Type;

export const SidebarTagDefinition = Schema.Struct({
  name: ThreadTag,
  color: Schema.optional(TrimmedNonEmptyString),
  collapseIntoSection: Schema.Boolean.pipe(Schema.withDecodingDefault(Effect.succeed(false))),
  sectionOrder: Schema.Number.pipe(Schema.withDecodingDefault(Effect.succeed(0))),
});
export type SidebarTagDefinition = typeof SidebarTagDefinition.Type;

export const SidebarOrganizationSettings = Schema.Struct({
  spaces: Schema.Array(SidebarSpace).pipe(Schema.withDecodingDefault(Effect.succeed([]))),
  threadGroups: Schema.Array(SidebarThreadGroup).pipe(
    Schema.withDecodingDefault(Effect.succeed([])),
  ),
  tagDefinitions: Schema.Array(SidebarTagDefinition).pipe(
    Schema.withDecodingDefault(Effect.succeed([])),
  ),
});
export type SidebarOrganizationSettings = typeof SidebarOrganizationSettings.Type;

export const DEFAULT_SIDEBAR_ORGANIZATION: SidebarOrganizationSettings = {
  spaces: [],
  threadGroups: [],
  tagDefinitions: [],
};
