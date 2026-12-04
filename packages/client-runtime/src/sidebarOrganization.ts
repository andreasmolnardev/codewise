import {
  EMPTY_SIDEBAR_FILTER,
  type SidebarFilter,
  type SidebarOrganizationSettings,
  type SidebarTagDefinition,
  type SidebarThreadGroup,
} from "@t3tools/contracts";

export interface SidebarOrganizableThread {
  readonly id: string;
  readonly projectKey: string;
  readonly tags?: ReadonlyArray<string> | undefined;
}

export type SidebarOrganizedItem<T extends SidebarOrganizableThread> =
  | { readonly kind: "thread"; readonly thread: T }
  | {
      readonly kind: "group";
      readonly group: SidebarThreadGroup;
      readonly threads: ReadonlyArray<T>;
      readonly primaryThread: T | null;
    };

export interface SidebarTagSection<T extends SidebarOrganizableThread> {
  readonly tag: SidebarTagDefinition;
  readonly items: ReadonlyArray<SidebarOrganizedItem<T>>;
}

export interface PartitionedSidebarItems<T extends SidebarOrganizableThread> {
  readonly activeItems: ReadonlyArray<SidebarOrganizedItem<T>>;
  readonly tagSections: ReadonlyArray<SidebarTagSection<T>>;
}

export function isSidebarFilterEmpty(filter: SidebarFilter): boolean {
  return (
    filter.projectIds.length === 0 &&
    filter.includeTags.length === 0 &&
    filter.excludeTags.length === 0
  );
}

export function areSidebarFiltersEqual(a: SidebarFilter, b: SidebarFilter): boolean {
  if (a.includeTagsMode !== b.includeTagsMode) return false;
  if (a.projectIds.length !== b.projectIds.length) return false;
  if (a.includeTags.length !== b.includeTags.length) return false;
  if (a.excludeTags.length !== b.excludeTags.length) return false;
  const projectSet = new Set(a.projectIds);
  if (!b.projectIds.every((id) => projectSet.has(id))) return false;
  const includeSet = new Set(a.includeTags);
  if (!b.includeTags.every((tag) => includeSet.has(tag))) return false;
  const excludeSet = new Set(a.excludeTags);
  return b.excludeTags.every((tag) => excludeSet.has(tag));
}

function matchesTagRules(
  tags: ReadonlyArray<string>,
  filter: Pick<SidebarFilter, "includeTags" | "includeTagsMode" | "excludeTags">,
): boolean {
  const tagSet = new Set(tags);
  if (filter.excludeTags.some((tag) => tagSet.has(tag))) {
    return false;
  }
  if (filter.includeTags.length === 0) {
    return true;
  }
  return filter.includeTagsMode === "all"
    ? filter.includeTags.every((tag) => tagSet.has(tag))
    : filter.includeTags.some((tag) => tagSet.has(tag));
}

export function matchesThreadSidebarFilter(
  thread: SidebarOrganizableThread,
  filter: SidebarFilter,
): boolean {
  if (filter.projectIds.length > 0 && !filter.projectIds.includes(thread.projectKey)) {
    return false;
  }
  return matchesTagRules(thread.tags ?? [], filter);
}

export function matchesGroupSidebarFilter<T extends SidebarOrganizableThread>(
  group: SidebarThreadGroup,
  memberThreads: ReadonlyArray<T>,
  primaryThread: T | null,
  filter: SidebarFilter,
): boolean {
  if (memberThreads.length === 0) return false;
  if (
    filter.projectIds.length > 0 &&
    !memberThreads.some((thread) => filter.projectIds.includes(thread.projectKey))
  ) {
    return false;
  }
  if (filter.includeTags.length === 0 && filter.excludeTags.length === 0) {
    return true;
  }
  if (matchesTagRules(group.tags, filter)) {
    return true;
  }
  if (primaryThread && matchesTagRules(primaryThread.tags ?? [], filter)) {
    return true;
  }
  return false;
}

export function resolveCollapsedTagSection(
  tags: ReadonlyArray<string>,
  tagDefinitions: ReadonlyArray<SidebarTagDefinition>,
): SidebarTagDefinition | null {
  if (tags.length === 0 || tagDefinitions.length === 0) return null;
  const tagSet = new Set(tags);
  const sectionDefs = tagDefinitions
    .filter((def) => def.collapseIntoSection && tagSet.has(def.name))
    .sort((a, b) => a.sectionOrder - b.sectionOrder || a.name.localeCompare(b.name));
  return sectionDefs[0] ?? null;
}

export function partitionSidebarItems<T extends SidebarOrganizableThread>(
  threads: ReadonlyArray<T>,
  organization: SidebarOrganizationSettings,
  filter: SidebarFilter = EMPTY_SIDEBAR_FILTER,
): PartitionedSidebarItems<T> {
  const threadById = new Map<string, T>();
  for (const thread of threads) {
    threadById.set(thread.id, thread);
  }

  const groupByThreadId = new Map<string, SidebarThreadGroup>();
  for (const group of organization.threadGroups) {
    for (const threadId of group.threadIds) {
      if (!groupByThreadId.has(threadId)) {
        groupByThreadId.set(threadId, group);
      }
    }
  }

  const emittedGroupIds = new Set<string>();
  const activeItems: Array<SidebarOrganizedItem<T>> = [];
  const sectionBuckets = new Map<
    string,
    { tag: SidebarTagDefinition; items: Array<SidebarOrganizedItem<T>> }
  >();

  const pushItem = (item: SidebarOrganizedItem<T>, itemTags: ReadonlyArray<string>) => {
    const sectionTag = resolveCollapsedTagSection(itemTags, organization.tagDefinitions);
    if (!sectionTag) {
      activeItems.push(item);
      return;
    }
    const existing = sectionBuckets.get(sectionTag.name);
    if (existing) {
      existing.items.push(item);
    } else {
      sectionBuckets.set(sectionTag.name, { tag: sectionTag, items: [item] });
    }
  };

  for (const thread of threads) {
    const group = groupByThreadId.get(thread.id);
    if (group) {
      if (emittedGroupIds.has(group.id)) continue;
      emittedGroupIds.add(group.id);

      const memberThreads = group.threadIds
        .map((id) => threadById.get(id))
        .filter((member): member is T => member !== undefined);
      const primaryThread =
        group.primaryThreadId != null ? (threadById.get(group.primaryThreadId) ?? null) : null;

      if (!matchesGroupSidebarFilter(group, memberThreads, primaryThread, filter)) {
        continue;
      }
      const effectiveTags = primaryThread?.tags?.length
        ? [...group.tags, ...primaryThread.tags]
        : group.tags;
      pushItem({ kind: "group", group, threads: memberThreads, primaryThread }, effectiveTags);
      continue;
    }

    if (!matchesThreadSidebarFilter(thread, filter)) {
      continue;
    }
    pushItem({ kind: "thread", thread }, thread.tags ?? []);
  }

  const tagSections = [...sectionBuckets.values()].sort(
    (a, b) => a.tag.sectionOrder - b.tag.sectionOrder || a.tag.name.localeCompare(b.tag.name),
  );

  return { activeItems, tagSections };
}

export function deriveNewThreadDefaultsFromFilter(filter: SidebarFilter): {
  readonly tags: ReadonlyArray<string>;
  readonly projectKey: string | null;
} {
  return {
    tags: filter.includeTags,
    projectKey: filter.projectIds.length === 1 ? (filter.projectIds[0] ?? null) : null,
  };
}
