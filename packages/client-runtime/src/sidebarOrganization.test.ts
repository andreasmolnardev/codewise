import { describe, expect, it } from "vitest";
import {
  DEFAULT_SIDEBAR_ORGANIZATION,
  EMPTY_SIDEBAR_FILTER,
  type SidebarFilter,
  type SidebarOrganizationSettings,
} from "@t3tools/contracts";

import {
  areSidebarFiltersEqual,
  deriveNewThreadDefaultsFromFilter,
  partitionSidebarItems,
  type SidebarOrganizableThread,
} from "./sidebarOrganization.ts";

const t = (
  id: string,
  projectKey: string,
  tags: ReadonlyArray<string> = [],
): SidebarOrganizableThread => ({
  id,
  projectKey,
  tags,
});

describe("sidebarOrganization", () => {
  it("matches ungrouped threads by project, includeTags (any/all), and excludeTags", () => {
    const threads = [
      t("t1", "p1", ["code", "urgent"]),
      t("t2", "p1", ["code"]),
      t("t3", "p2", ["personal"]),
    ];

    const anyFilter: SidebarFilter = {
      projectIds: ["p1"],
      includeTags: ["urgent", "personal"],
      includeTagsMode: "any",
      excludeTags: [],
    };
    const anyRes = partitionSidebarItems(threads, DEFAULT_SIDEBAR_ORGANIZATION, anyFilter);
    expect(anyRes.activeItems.map((i) => (i.kind === "thread" ? i.thread.id : i.group.id))).toEqual(
      ["t1"],
    );

    const allFilter: SidebarFilter = {
      projectIds: [],
      includeTags: ["code", "urgent"],
      includeTagsMode: "all",
      excludeTags: [],
    };
    const allRes = partitionSidebarItems(threads, DEFAULT_SIDEBAR_ORGANIZATION, allFilter);
    expect(allRes.activeItems.map((i) => (i.kind === "thread" ? i.thread.id : i.group.id))).toEqual(
      ["t1"],
    );

    const excludeFilter: SidebarFilter = {
      projectIds: [],
      includeTags: [],
      includeTagsMode: "any",
      excludeTags: ["personal"],
    };
    const excludeRes = partitionSidebarItems(threads, DEFAULT_SIDEBAR_ORGANIZATION, excludeFilter);
    expect(
      excludeRes.activeItems.map((i) => (i.kind === "thread" ? i.thread.id : i.group.id)),
    ).toEqual(["t1", "t2"]);
  });

  it("matches cross-project groups by any member project and by group or primary thread tags", () => {
    const threads = [
      t("t1", "p1", ["retro"]),
      t("t2", "p2", ["code"]),
      t("t3", "p3", ["unrelated"]),
    ];
    const org: SidebarOrganizationSettings = {
      spaces: [],
      tagDefinitions: [],
      threadGroups: [
        {
          id: "g1",
          name: "Issue #42",
          threadIds: ["t1", "t2"],
          primaryThreadId: "t2",
          tags: [],
        },
      ],
    };

    // Matches p1 even though primary thread is in p2, and matches tag "code" via primary thread
    const res = partitionSidebarItems(threads, org, {
      projectIds: ["p1"],
      includeTags: ["code"],
      includeTagsMode: "any",
      excludeTags: [],
    });
    expect(res.activeItems).toHaveLength(1);
    expect(res.activeItems[0]?.kind).toBe("group");

    // Does NOT match tag "retro" because non-primary member tag does not match group filter
    const nonPrimaryRes = partitionSidebarItems(threads, org, {
      projectIds: [],
      includeTags: ["retro"],
      includeTagsMode: "any",
      excludeTags: [],
    });
    expect(nonPrimaryRes.activeItems).toHaveLength(0);
  });

  it("buckets threads and groups into the first matching collapsed tag section without duplicates", () => {
    const threads = [t("t1", "p1", ["backlog", "waiting"]), t("t2", "p1", ["active"])];
    const org: SidebarOrganizationSettings = {
      spaces: [],
      threadGroups: [],
      tagDefinitions: [
        { name: "waiting", collapseIntoSection: true, sectionOrder: 2 },
        { name: "backlog", collapseIntoSection: true, sectionOrder: 1 },
      ],
    };

    const res = partitionSidebarItems(threads, org, EMPTY_SIDEBAR_FILTER);
    expect(res.activeItems.map((i) => (i.kind === "thread" ? i.thread.id : i.group.id))).toEqual([
      "t2",
    ]);
    expect(res.tagSections).toHaveLength(1);
    expect(res.tagSections[0]?.tag.name).toBe("backlog");
    expect(res.tagSections[0]?.items).toHaveLength(1);
  });

  it("derives new thread defaults and compares filters", () => {
    const f1: SidebarFilter = {
      projectIds: ["p1"],
      includeTags: ["code"],
      includeTagsMode: "any",
      excludeTags: ["backlog"],
    };
    expect(deriveNewThreadDefaultsFromFilter(f1)).toEqual({
      tags: ["code"],
      projectKey: "p1",
    });
    expect(areSidebarFiltersEqual(f1, { ...f1 })).toBe(true);
    expect(areSidebarFiltersEqual(f1, EMPTY_SIDEBAR_FILTER)).toBe(false);
  });
});
