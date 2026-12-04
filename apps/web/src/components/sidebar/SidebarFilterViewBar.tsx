import { useState } from "react";
import { T, useGT } from "gt-react";
import { FilterIcon, RotateCcwIcon, SaveIcon, XIcon } from "lucide-react";
import { EMPTY_SIDEBAR_FILTER, type SidebarFilter, type SidebarSpace } from "@t3tools/contracts";
import {
  areSidebarFiltersEqual,
  isSidebarFilterEmpty,
} from "@t3tools/client-runtime/sidebar-organization";
import type { SidebarSpaceProjectOption } from "./SidebarSpacesBar";

interface SidebarFilterViewBarProps {
  readonly spaces: ReadonlyArray<SidebarSpace>;
  readonly activeSpace: SidebarSpace | null;
  readonly startingFromSpaceId: string | null;
  readonly effectiveFilter: SidebarFilter;
  readonly projects: ReadonlyArray<SidebarSpaceProjectOption>;
  readonly availableTags: ReadonlyArray<string>;
  readonly onChangeStartingFromSpace: (spaceId: string | null) => void;
  readonly onChangeFilter: (filter: SidebarFilter) => void;
  readonly onResetToActiveSpace: () => void;
  readonly onUpdateActiveSpaceFilter: () => void;
  readonly onSaveAsNewSpace: (name: string, emoji: string) => void;
}

export function SidebarFilterViewBar({
  spaces,
  activeSpace,
  startingFromSpaceId,
  effectiveFilter,
  projects,
  availableTags,
  onChangeStartingFromSpace,
  onChangeFilter,
  onResetToActiveSpace,
  onUpdateActiveSpaceFilter,
  onSaveAsNewSpace,
}: SidebarFilterViewBarProps) {
  const gt = useGT();
  const [expanded, setExpanded] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");
  const [savingAsSpace, setSavingAsSpace] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState("");
  const [newSpaceEmoji, setNewSpaceEmoji] = useState("✨");

  const activeSpaceFilter = activeSpace?.filter ?? EMPTY_SIDEBAR_FILTER;
  const isOverridden = !areSidebarFiltersEqual(effectiveFilter, activeSpaceFilter);
  const hasAnyFilter = !isSidebarFilterEmpty(effectiveFilter);

  const toggleProject = (projectKey: string) => {
    const next = effectiveFilter.projectIds.includes(projectKey)
      ? effectiveFilter.projectIds.filter((id) => id !== projectKey)
      : [...effectiveFilter.projectIds, projectKey];
    onChangeFilter({ ...effectiveFilter, projectIds: next });
  };

  const toggleIncludeTag = (tag: string) => {
    const next = effectiveFilter.includeTags.includes(tag)
      ? effectiveFilter.includeTags.filter((item) => item !== tag)
      : [...effectiveFilter.includeTags, tag];
    onChangeFilter({
      ...effectiveFilter,
      includeTags: next,
      excludeTags: effectiveFilter.excludeTags.filter((item) => item !== tag),
    });
  };

  const toggleExcludeTag = (tag: string) => {
    const next = effectiveFilter.excludeTags.includes(tag)
      ? effectiveFilter.excludeTags.filter((item) => item !== tag)
      : [...effectiveFilter.excludeTags, tag];
    onChangeFilter({
      ...effectiveFilter,
      excludeTags: next,
      includeTags: effectiveFilter.includeTags.filter((item) => item !== tag),
    });
  };

  const addCustomIncludeTag = () => {
    const trimmed = newTagInput.trim();
    if (!trimmed) return;
    if (!effectiveFilter.includeTags.includes(trimmed)) {
      onChangeFilter({
        ...effectiveFilter,
        includeTags: [...effectiveFilter.includeTags, trimmed],
      });
    }
    setNewTagInput("");
  };

  return (
    <div data-testid="sidebar-filter-view-bar" className="px-2 pb-1">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className={`inline-flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors ${
            hasAnyFilter || isOverridden
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
          }`}
        >
          <FilterIcon className="size-3.5 shrink-0" />
          <span className="truncate">
            {activeSpace ? `${activeSpace.emoji} ${activeSpace.name}` : gt`Filter view`}
            {isOverridden ? gt` (modified)` : ""}
          </span>
        </button>

        {isOverridden ? (
          <button
            type="button"
            aria-label={gt`Reset to active Space`}
            onClick={onResetToActiveSpace}
            className="flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <RotateCcwIcon className="size-3" />
          </button>
        ) : null}
      </div>

      {expanded ? (
        <div className="mt-1.5 flex flex-col gap-2 rounded-md border border-border/80 bg-popover p-2 text-xs shadow-sm">
          <div className="flex items-center gap-1">
            <label
              htmlFor="sidebar-starting-from-space"
              className="shrink-0 text-2xs text-muted-foreground"
            >
              <T>Starting from</T>
            </label>
            <select
              id="sidebar-starting-from-space"
              value={startingFromSpaceId ?? ""}
              onChange={(event) =>
                onChangeStartingFromSpace(event.target.value ? event.target.value : null)
              }
              className="min-w-0 flex-1 rounded border border-input bg-background px-1.5 py-0.5 text-xs"
            >
              <option value="">{gt`None (All)`}</option>
              {spaces.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.emoji} {space.name}
                </option>
              ))}
            </select>
            {startingFromSpaceId !== null ? (
              <button
                type="button"
                aria-label={gt`Clear starting Space`}
                onClick={() => onChangeStartingFromSpace(null)}
                className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <XIcon className="size-3" />
              </button>
            ) : null}
          </div>

          {projects.length > 0 ? (
            <div className="flex flex-col gap-1">
              <span className="text-2xs text-muted-foreground">
                <T>Projects</T>
              </span>
              <div className="flex flex-wrap gap-1">
                {projects.map((project) => {
                  const selected = effectiveFilter.projectIds.includes(project.key);
                  return (
                    <button
                      key={project.key}
                      type="button"
                      onClick={() => toggleProject(project.key)}
                      className={`rounded px-1.5 py-0.5 text-2xs transition-colors ${
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {project.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-2xs text-muted-foreground">
                <T>Tags</T>
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeFilter({
                    ...effectiveFilter,
                    includeTagsMode: effectiveFilter.includeTagsMode === "any" ? "all" : "any",
                  })
                }
                className="rounded bg-muted px-1.5 py-0.5 text-3xs uppercase text-muted-foreground hover:text-foreground"
              >
                {effectiveFilter.includeTagsMode === "all" ? gt`Match: all` : gt`Match: any`}
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {[
                ...new Set([
                  ...availableTags,
                  ...effectiveFilter.includeTags,
                  ...effectiveFilter.excludeTags,
                ]),
              ].map((tag) => {
                const included = effectiveFilter.includeTags.includes(tag);
                const excluded = effectiveFilter.excludeTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={(event) => {
                      if (event.shiftKey) {
                        toggleExcludeTag(tag);
                      } else {
                        toggleIncludeTag(tag);
                      }
                    }}
                    className={`rounded px-1.5 py-0.5 text-2xs transition-colors ${
                      included
                        ? "bg-primary text-primary-foreground"
                        : excluded
                          ? "bg-destructive/20 text-destructive line-through"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1 pt-0.5">
              <input
                aria-label={gt`Add filter tag`}
                placeholder={gt`Add tag filter...`}
                value={newTagInput}
                onChange={(event) => setNewTagInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCustomIncludeTag();
                  }
                }}
                className="min-w-0 flex-1 rounded border border-input bg-background px-1.5 py-0.5 text-xs"
              />
              <button
                type="button"
                onClick={addCustomIncludeTag}
                className="rounded bg-muted px-2 py-0.5 text-2xs hover:bg-muted/80"
              >
                <T>Add</T>
              </button>
            </div>
          </div>

          {isOverridden ? (
            <div className="flex flex-wrap items-center gap-1 border-t border-border/60 pt-1.5">
              {activeSpace ? (
                <button
                  type="button"
                  onClick={onUpdateActiveSpaceFilter}
                  className="inline-flex items-center gap-1 rounded bg-muted px-2 py-1 text-2xs hover:bg-muted/80"
                >
                  <SaveIcon className="size-3" />
                  {gt`Update ${{ name: activeSpace.name }}`}
                </button>
              ) : null}
              {savingAsSpace ? (
                <div className="flex w-full items-center gap-1 pt-1">
                  <input
                    aria-label={gt`New space emoji`}
                    value={newSpaceEmoji}
                    onChange={(event) => setNewSpaceEmoji(event.target.value)}
                    className="w-8 rounded border border-input bg-background px-1 py-0.5 text-center text-xs"
                    maxLength={4}
                  />
                  <input
                    aria-label={gt`New space name`}
                    placeholder={gt`Space name`}
                    value={newSpaceName}
                    onChange={(event) => setNewSpaceName(event.target.value)}
                    className="min-w-0 flex-1 rounded border border-input bg-background px-1.5 py-0.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={!newSpaceName.trim()}
                    onClick={() => {
                      if (!newSpaceName.trim()) return;
                      onSaveAsNewSpace(newSpaceName.trim(), newSpaceEmoji.trim() || "✨");
                      setNewSpaceName("");
                      setSavingAsSpace(false);
                    }}
                    className="rounded bg-primary px-2 py-0.5 text-2xs text-primary-foreground disabled:opacity-50"
                  >
                    <T>Save</T>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSavingAsSpace(true)}
                  className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-1 text-2xs text-primary hover:bg-primary/20"
                >
                  <T>Save as Space</T>
                </button>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
