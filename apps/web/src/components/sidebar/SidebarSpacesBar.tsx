import { useState } from "react";
import { T, useGT } from "gt-react";
import { PlusIcon, PencilIcon, Trash2Icon, CheckIcon, XIcon } from "lucide-react";
import { EMPTY_SIDEBAR_FILTER, type SidebarFilter, type SidebarSpace } from "@t3tools/contracts";

export interface SidebarSpaceProjectOption {
  readonly key: string;
  readonly label: string;
}

interface SidebarSpacesBarProps {
  readonly spaces: ReadonlyArray<SidebarSpace>;
  readonly activeSpaceId: string | null;
  readonly projects: ReadonlyArray<SidebarSpaceProjectOption>;
  readonly availableTags: ReadonlyArray<string>;
  readonly onSelectSpace: (spaceId: string | null) => void;
  readonly onSaveSpace: (space: SidebarSpace) => void;
  readonly onDeleteSpace: (spaceId: string) => void;
}

function parseTagList(raw: string): ReadonlyArray<string> {
  return [
    ...new Set(
      raw
        .split(",")
        .map((part) => part.trim())
        .filter((part) => part.length > 0),
    ),
  ];
}

export function SidebarSpacesBar({
  spaces,
  activeSpaceId,
  projects,
  availableTags,
  onSelectSpace,
  onSaveSpace,
  onDeleteSpace,
}: SidebarSpacesBarProps) {
  const gt = useGT();
  const [editingSpace, setEditingSpace] = useState<SidebarSpace | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftEmoji, setDraftEmoji] = useState("📁");
  const [draftProjectIds, setDraftProjectIds] = useState<ReadonlyArray<string>>([]);
  const [draftIncludeTags, setDraftIncludeTags] = useState("");
  const [draftExcludeTags, setDraftExcludeTags] = useState("");

  const sortedSpaces = [...spaces].sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name),
  );

  const openEditor = (space: SidebarSpace | null) => {
    const next: SidebarSpace = space ?? {
      id: `space-${crypto.randomUUID().slice(0, 8)}`,
      name: "",
      emoji: "💻",
      filter: EMPTY_SIDEBAR_FILTER,
      order: spaces.length,
    };
    setEditingSpace(next);
    setDraftName(next.name);
    setDraftEmoji(next.emoji);
    setDraftProjectIds(next.filter.projectIds);
    setDraftIncludeTags(next.filter.includeTags.join(", "));
    setDraftExcludeTags(next.filter.excludeTags.join(", "));
  };

  const commitEditor = () => {
    if (!editingSpace) return;
    const trimmedName = draftName.trim();
    const trimmedEmoji = draftEmoji.trim() || "📁";
    if (!trimmedName) return;
    const filter: SidebarFilter = {
      projectIds: draftProjectIds,
      includeTags: parseTagList(draftIncludeTags),
      includeTagsMode: editingSpace.filter.includeTagsMode,
      excludeTags: parseTagList(draftExcludeTags),
    };
    onSaveSpace({
      ...editingSpace,
      name: trimmedName,
      emoji: trimmedEmoji,
      filter,
    });
    setEditingSpace(null);
  };

  const toggleProject = (projectKey: string) => {
    setDraftProjectIds((current) =>
      current.includes(projectKey)
        ? current.filter((key) => key !== projectKey)
        : [...current, projectKey],
    );
  };

  return (
    <div
      data-testid="sidebar-spaces-bar"
      className="border-t border-border/70 bg-sidebar px-2 py-1.5"
    >
      {editingSpace ? (
        <div className="mb-2 flex flex-col gap-1.5 rounded-md border border-border/80 bg-popover p-2 text-xs shadow-sm">
          <div className="flex items-center gap-1.5">
            <input
              aria-label={gt`Space emoji`}
              value={draftEmoji}
              onChange={(event) => setDraftEmoji(event.target.value)}
              className="w-10 rounded border border-input bg-background px-1.5 py-1 text-center text-sm"
              maxLength={4}
            />
            <input
              aria-label={gt`Space name`}
              placeholder={gt`Space name`}
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              className="min-w-0 flex-1 rounded border border-input bg-background px-2 py-1 text-xs"
            />
          </div>

          {projects.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {projects.map((project) => {
                const selected = draftProjectIds.includes(project.key);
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
          ) : null}

          <input
            aria-label={gt`Include tags`}
            placeholder={
              availableTags.length > 0
                ? gt`Include tags (e.g. ${{ tags: availableTags.slice(0, 3).join(", ") }})`
                : gt`Include tags (comma-separated)`
            }
            value={draftIncludeTags}
            onChange={(event) => setDraftIncludeTags(event.target.value)}
            className="rounded border border-input bg-background px-2 py-1 text-xs"
          />
          <input
            aria-label={gt`Exclude tags`}
            placeholder={gt`Exclude tags (comma-separated)`}
            value={draftExcludeTags}
            onChange={(event) => setDraftExcludeTags(event.target.value)}
            className="rounded border border-input bg-background px-2 py-1 text-xs"
          />

          <div className="flex items-center justify-between pt-0.5">
            {spaces.some((space) => space.id === editingSpace.id) ? (
              <button
                type="button"
                onClick={() => {
                  onDeleteSpace(editingSpace.id);
                  setEditingSpace(null);
                }}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-2xs text-destructive hover:bg-destructive/10"
              >
                <Trash2Icon className="size-3" />
                <T>Delete</T>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setEditingSpace(null)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-2xs text-muted-foreground hover:bg-muted"
              >
                <XIcon className="size-3" />
                <T>Cancel</T>
              </button>
              <button
                type="button"
                disabled={!draftName.trim()}
                onClick={commitEditor}
                className="inline-flex items-center gap-1 rounded bg-primary px-2 py-1 text-2xs text-primary-foreground disabled:opacity-50"
              >
                <CheckIcon className="size-3" />
                <T>Save</T>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-1 overflow-x-auto">
        <button
          type="button"
          aria-label={gt`All threads`}
          aria-pressed={activeSpaceId === null}
          onClick={() => onSelectSpace(null)}
          className={`flex h-7 shrink-0 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors ${
            activeSpaceId === null
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
          }`}
        >
          <T>All</T>
        </button>

        {sortedSpaces.map((space) => {
          const isActive = activeSpaceId === space.id;
          return (
            <div key={space.id} className="group/space relative flex shrink-0 items-center">
              <button
                type="button"
                aria-label={space.name}
                aria-pressed={isActive}
                onClick={() => onSelectSpace(space.id)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  openEditor(space);
                }}
                className={`flex h-7 min-w-7 items-center justify-center gap-1 rounded-md px-1.5 text-sm transition-colors ${
                  isActive
                    ? "bg-accent text-accent-foreground ring-1 ring-border/70"
                    : "opacity-75 hover:bg-accent/50 hover:opacity-100"
                }`}
              >
                <span>{space.emoji}</span>
              </button>
              {isActive ? (
                <button
                  type="button"
                  aria-label={gt`Edit ${{ name: space.name }}`}
                  onClick={() => openEditor(space)}
                  className="ml-0.5 flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <PencilIcon className="size-3" />
                </button>
              ) : null}
            </div>
          );
        })}

        <button
          type="button"
          aria-label={gt`New Space`}
          onClick={() => openEditor(null)}
          className="ml-auto flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        >
          <PlusIcon className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
