import { useState } from "react";
import { Settings2 } from "lucide-react";
import useSWR from "swr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  importGet,
  importMutate,
  importPath,
} from "@/lib/http/apis/admin/question-import";
import type {
  ImportGroup,
  ImportItem,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import { SignedImage } from "../SignedImage";
import { choiceMarker, revertLabel, structureLabel } from "./review-labels";

export type StructureMode =
  | "merge"
  | "group"
  | "ungroup"
  | "move"
  | "support"
  | "revert"
  | null;
export function itemOperation(jobId: number, input: Record<string, unknown>) {
  return importMutate<{ itemIds: number[]; groupId?: number }>(
    `${importPath}/${jobId}/item-operations`,
    "post",
    input,
  );
}

const place = (value: string) =>
  value.startsWith("choice:")
    ? { kind: "choice", index: Number(value.split(":")[1]) }
    : { kind: value };
const selectStyle = "min-h-9 w-full rounded-md border px-2 text-sm";

export function StructureMenu({
  jobId,
  item,
  groups,
  mode,
  setMode,
  onSplit,
  refresh,
  disabled,
}: {
  jobId: number;
  item: ImportItem;
  groups: ImportGroup[];
  mode: StructureMode;
  setMode: (mode: StructureMode) => void;
  onSplit: () => void;
  refresh: () => Promise<void>;
  disabled: boolean;
}) {
  const [groupId, setGroupId] = useState("");
  const [title, setTitle] = useState("");
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const path = `${importPath}/${jobId}/items`;
  const current = useSWR<ImportItem>(
    mode === "merge" ? `${path}/${item.id}` : null,
    importGet,
    { revalidateOnFocus: false },
  );
  const next = useSWR<ImportItem>(
    mode === "merge" && current.data?.nextId
      ? `${path}/${current.data.nextId}`
      : null,
    importGet,
    { revalidateOnFocus: false },
  );
  const candidate =
    next.data?.sectionId === item.sectionId &&
    next.data?.group?.id === item.group?.id &&
    next.data?.reviewStatus !== "REGISTERED"
      ? next.data
      : undefined;
  const places = [
    { key: "question", label: "문제 그림", assets: item.draft.photoAssetIds },
    ...(item.group && !item.group.liveVersion
      ? [{ key: "group", label: "세트에서 함께 보는 그림", assets: item.group.assetIds }]
      : []),
    ...item.draft.answers.map((answer, i) => ({
      key: `choice:${i + 1}`,
      label: `보기 ${choiceMarker(i + 1)}`,
      assets: answer.assetId ? [answer.assetId] : [],
    })),
  ];
  const photos = places.flatMap(({ key, label, assets }) =>
    assets.map((id) => ({ id, from: key, label })),
  );
  const changeMode = (value: StructureMode) => {
    setGroupId("");
    setTitle("");
    setTargets({});
    setMode(value);
  };

  async function run(op: string, extra: Record<string, unknown> = {}) {
    if (busy || disabled) return;
    setBusy(true);
    try {
      if (op === "REVERT")
        await importMutate(`${path}/${item.id}/revert`, "post", {
          version: item.version,
        });
      else
        await itemOperation(jobId, {
          op,
          itemId: item.id,
          version: item.version,
          ...extra,
        });
      changeMode(null);
      await refresh();
      toast.success("문제 구성을 저장했어요.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const description = {
    merge: candidate
      ? `이 문제와 바로 다음 ${candidate.sourceNumber}번 문제를 합쳐요. 합친 뒤 정답을 다시 확인해야 해요.`
      : current.isLoading || next.isLoading
        ? "다음 문제를 찾고 있어요."
        : "문서의 같은 부분, 같은 세트에 있는 다음 문제와 합칠 수 있어요.",
    group: "함께 보는 지문·그림이 있는 세트에 넣거나 새 세트를 만들 수 있어요.",
    ungroup: "이 문제를 세트에서 빼서 따로 보여 줘요.",
    move: "옮길 그림과 새 위치를 골라 주세요.",
    support: "이 문제를 등록할 수 있는지 없는지를 바꾸고 다시 확인해요.",
    revert: "직접 고친 내용을 지우고 AI가 처음 읽은 내용으로 돌려요.",
  };
  const titles = {
    merge: "다음 문제와 합치기",
    group: "세트에 넣기",
    ungroup: "세트에서 빼기",
    move: "그림 위치 바꾸기",
    support:
      item.support === "SUPPORTED"
        ? "등록할 수 없는 문제로 바꾸기"
        : "등록할 수 있는 문제로 바꾸기",
    revert: revertLabel,
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" disabled={disabled || busy}>
            <Settings2 aria-hidden="true" /> {structureLabel}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-w-[calc(100vw-2rem)]">
          <DropdownMenuItem onSelect={() => changeMode("merge")}>
            {titles.merge}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onSplit}>
            이 문제를 둘로 나누기
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => changeMode("group")}>
            {titles.group}
          </DropdownMenuItem>
          {item.group && (
            <DropdownMenuItem onSelect={() => changeMode("ungroup")}>
              {titles.ungroup}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => changeMode("move")}>
            {titles.move}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => changeMode("support")}>
            {titles.support}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => changeMode("revert")}>
            {titles.revert}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={!!mode}
        onOpenChange={(open) => {
          if (!open && !busy) changeMode(null);
        }}
      >
        {mode && (
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
            <DialogTitle>{titles[mode]}</DialogTitle>
            <DialogDescription>{description[mode]}</DialogDescription>
            {mode === "merge" && candidate && (
              <p className="rounded border p-3 text-sm">
                {candidate.sourceNumber}번 · {candidate.draft.title}
              </p>
            )}
            {mode === "group" && (
              <div className="space-y-2">
                <label className="grid gap-1 text-sm">
                  세트 고르기
                  <select
                    className={selectStyle}
                    value={groupId}
                    onChange={(event) => setGroupId(event.target.value)}
                  >
                    <option value="">새 세트 만들기</option>
                    {groups.map((group, i) => (
                      <option key={group.id} value={group.id}>
                        {group.title ||
                          group.members
                            ?.map((member) => `${member.sourceNumber}번`)
                            .join(", ") ||
                          `${i + 1}번째 세트`}
                      </option>
                    ))}
                  </select>
                </label>
                {!groupId && (
                  <Input
                    aria-label="새 세트 이름표"
                    placeholder="새 세트 이름표"
                    value={title}
                    maxLength={255}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                )}
              </div>
            )}
            {mode === "move" &&
              (photos.length ? (
                <ul className="space-y-3">
                  {photos.map(({ id, from, label }) => {
                    const key = `${from}:${id}`;
                    const target = targets[key] ?? "";
                    return (
                      <li
                        key={key}
                        className="grid items-center gap-3 rounded border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
                      >
                        <SignedImage
                          jobId={jobId}
                          asset={
                            item.assets.find((asset) => asset.id === id) ?? {
                              id,
                            }
                          }
                          label={label}
                        />
                        <div className="space-y-2">
                          <p className="text-sm">현재 위치 · {label}</p>
                          <select
                            aria-label="그림이 들어갈 곳"
                            className={selectStyle}
                            value={target}
                            onChange={(event) =>
                              setTargets({
                                ...targets,
                                [key]: event.target.value,
                              })
                            }
                          >
                            <option value="">옮길 위치 고르기</option>
                            {places
                              .filter((entry) => entry.key !== from)
                              .map((entry) => (
                                <option key={entry.key} value={entry.key}>
                                  {entry.label}
                                </option>
                              ))}
                          </select>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!target || busy}
                            onClick={() =>
                              void run("MOVE_ASSET", {
                                assetId: id,
                                from: place(from),
                                to: place(target),
                              })
                            }
                          >
                            그림 옮기기
                          </Button>
                          {!target && (
                            <p className="text-xs text-muted-foreground">
                              옮길 위치를 골라 주세요.
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm">옮길 수 있는 그림이 없어요.</p>
              ))}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => changeMode(null)}
              >
                닫기
              </Button>
              {mode === "merge" && candidate && (
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run("MERGE_ITEMS", {
                      otherItemId: candidate.id,
                      otherVersion: candidate.version,
                    })
                  }
                >
                  합치기
                </Button>
              )}
              {mode === "group" && (
                <Button
                  disabled={busy || (!groupId && !title.trim())}
                  onClick={() =>
                    void run(
                      "SET_GROUP",
                      groupId
                        ? { groupId: Number(groupId) }
                        : { title: title.trim() },
                    )
                  }
                >
                  세트에 넣기
                </Button>
              )}
              {mode === "ungroup" && (
                <Button disabled={busy} onClick={() => void run("UNSET_GROUP")}>
                  세트에서 빼기
                </Button>
              )}
              {mode === "support" && (
                <Button
                  disabled={busy}
                  onClick={() =>
                    void run("SET_SUPPORT", {
                      support:
                        item.support === "SUPPORTED"
                          ? "UNSUPPORTED"
                          : "SUPPORTED",
                    })
                  }
                >
                  바꾸기
                </Button>
              )}
              {mode === "revert" && (
                <Button disabled={busy} onClick={() => void run("REVERT")}>
                  되돌리기
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
