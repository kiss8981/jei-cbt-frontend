"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  importGet,
  importItemPath,
  importMutate,
  importPath,
} from "@/lib/http/apis/admin/question-import";
import type { ImportJob } from "@/lib/http/apis/dtos/admin/question-import/question-import";
import type {
  ImportItem,
  ImportDraft,
  ImportDuplicate,
  ReviewAction,
  ReviewList,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import { useImportReviewStore } from "@/lib/store/stores/question-import-review-store";
import { cn } from "@/lib/utils";
import { importPanel } from "../ImportPage";
import { useImportConfirm } from "../useImportConfirm";
import { ItemEditor } from "../ItemEditor";
import { SignedImage } from "../SignedImage";
import { AnswerSheetDialog } from "./AnswerSheetDialog";
import { BulkConfirmBanner } from "./BulkConfirmBanner";
import { DuplicateCompareDialog } from "./DuplicateCompareDialog";
import { ItemListSheet } from "./ItemListSheet";
import { answerFromEvidence, pickAnswer } from "./review-answer";
import { buildChecks, type CheckAction } from "./review-checks";
import { choiceMarker } from "./review-labels";
import { ReviewActions } from "./ReviewActions";
import { ReviewChecks } from "./ReviewChecks";
import { guideKey, ReviewGuide } from "./ReviewGuide";
import { ReviewResult } from "./ReviewResult";
import { ReviewSource } from "./ReviewSource";
import { ReviewTopBar } from "./ReviewTopBar";
import { RegisterBar } from "./RegisterBar";
import {
  itemOperation,
  StructureMenu,
  type StructureMode,
} from "./StructureMenu";

export function ReviewScreen({
  job,
  reload,
  onPendingChange,
  onDirty,
}: {
  job: ImportJob;
  reload: () => Promise<void>;
  onPendingChange?: (pending: boolean) => void;
  onDirty?: (dirty: boolean) => void;
}) {
  const { mutate: invalidate } = useSWRConfig();
  const { bucket, bucketTo, itemId, select } = useImportReviewStore();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const { confirm, dialog } = useImportConfirm();
  const [mode, setMode] = useState<StructureMode>(null);
  const [splitMode, setSplitMode] = useState(false);
  const [splitAt, setSplitAt] = useState<string | null>(null);
  const [splitNumber, setSplitNumber] = useState("");
  const [answerSheet, setAnswerSheet] = useState(false);
  const [originalImages, setOriginalImages] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [compare, setCompare] = useState<ImportDuplicate | null>(null);
  const [multiItem, setMultiItem] = useState<number | null>(null);
  const [duplicate, setDuplicate] = useState<{
    id: number;
    value: "REGISTER" | "NONE";
  } | null>(null);
  const path = `${importPath}/${job.id}`;
  const list = useSWR<ReviewList>(`${path}/items?bucket=${bucket}`, importGet);
  const active = useSWR<ImportItem>(
    itemId ? importItemPath(job.id, itemId, bucket) : null,
    importGet,
    { revalidateOnFocus: false },
  );
  const item = useMemo(
    () =>
      duplicate && active.data?.id === duplicate.id
        ? { ...active.data, duplicateDecision: duplicate.value }
        : active.data,
    [active.data, duplicate],
  );
  const editable = !!item && item.reviewStatus !== "REGISTERED";
  const checks = item ? buildChecks(item) : [];
  const blockers = checks.filter(
    ({ tone, resolved }) => tone === "block" && !resolved,
  ).length;

  const reportDirty = useCallback(
    (value: boolean) => {
      setDirty(value);
      onDirty?.(value);
    },
    [onDirty],
  );

  const move = useCallback(
    async (id: number) => {
      if (busy) return;
      if (
        dirty &&
        !(await confirm({
          title: "저장하지 않은 수정을 취소할까요?",
          detail: "저장하지 않은 내용은 사라져요.",
          action: "취소하고 이동",
        }))
      )
        return;
      reportDirty(false);
      setEditing(false);
      setSplitMode(false);
      setSplitAt(null);
      setMode(null);
      setListOpen(false);
      select(id);
    },
    [busy, confirm, dirty, reportDirty, select],
  );

  useEffect(() => {
    try {
      setGuideOpen(localStorage.getItem(guideKey) !== "true");
    } catch {
      setGuideOpen(true);
    }
  }, []);

  useEffect(() => {
    if (busy || !list.data || active.isLoading || active.error) return;
    if (!itemId || item?.position?.index === 0) {
      const first = list.data.items[0]?.id ?? null;
      if (first !== itemId) select(first);
    }
  }, [
    active.error,
    active.isLoading,
    busy,
    item?.position?.index,
    itemId,
    list.data,
    select,
  ]);

  const decide = useCallback(
    async (action: ReviewAction, override?: "REGISTER" | "SKIP") => {
      if (
        !item ||
        busy ||
        dirty ||
        item.reviewStatus === "REGISTERED" ||
        (action === "APPROVE" && blockers)
      )
        return;
      setBusy(true);
      try {
        await importMutate<ImportItem>(
          `${path}/items/${item.id}/review`,
          "post",
          {
            version: item.version,
            action,
            duplicateDecision:
              action === "RESET"
                ? "NONE"
                : (override ?? item.duplicateDecision),
            liveGroupVersion: item.group?.liveVersion,
          },
        );
        setSplitMode(false);
        select(item.nextId ?? null);
        setDuplicate(null);
        await Promise.all([
          list.mutate(),
          reload(),
          invalidate(`${path}/summary`),
        ]);
      } catch (error) {
        toast.error((error as Error).message);
        await active.mutate().catch(() => undefined);
      } finally {
        setBusy(false);
      }
    },
    [
      active,
      blockers,
      busy,
      dirty,
      invalidate,
      item,
      list,
      path,
      reload,
      select,
    ],
  );

  const refresh = useCallback(async () => {
    await Promise.all([
      active.mutate(),
      list.mutate(),
      reload(),
      invalidate(`${path}/summary`),
    ]);
  }, [active, invalidate, list, path, reload]);

  async function split() {
    if (!item || !splitAt || !splitNumber.trim() || busy || dirty) return;
    setBusy(true);
    try {
      await itemOperation(job.id, {
        op: "SPLIT_ITEM",
        version: item.version,
        itemId: item.id,
        blockId: splitAt,
        sourceNumber: splitNumber.trim(),
      });
      setSplitAt(null);
      setSplitMode(false);
      await refresh();
      toast.success("문제를 둘로 나눴어요. 정답을 다시 확인해 주세요.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function closeEditor() {
    if (
      dirty &&
      !(await confirm({
        title: "저장하지 않은 수정을 취소할까요?",
        detail: "저장하지 않고 편집을 닫으면 수정한 내용이 사라져요.",
        action: "저장하지 않고 닫기",
      }))
    )
      return;
    reportDirty(false);
    setEditing(false);
  }

  async function saveDraft(
    target: ImportItem,
    draft: ImportDraft,
    options: { confirmAnswer?: boolean; undoAnswer?: boolean; unitId?: number },
  ) {
    setBusy(true);
    try {
      const next = await importMutate<ImportItem>(
        `${path}/items/${target.id}`,
        "put",
        { version: target.version, draft, ...options },
      );
      await refresh();
      return next;
    } catch (error) {
      toast.error((error as Error).message);
      await active.mutate().catch(() => undefined);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function setAnswer(draft: ImportDraft | null, label?: string) {
    if (!item || busy || dirty || !editable) return;
    if (!draft) {
      setEditing(true);
      return;
    }
    const next = await saveDraft(item, draft, { confirmAnswer: true });
    if (next)
      toast.success(
        label ? `정답을 ${label}(으)로 바꿨어요.` : "정답을 바꿨어요.",
        {
          action: {
            label: "되돌리기",
            onClick: () =>
              void saveDraft(next, item.draft, { undoAnswer: true }),
          },
        },
      );
  }

  function action(check: CheckAction) {
    if (!item) return;
    switch (check.kind) {
      case "answer":
        return void setAnswer(answerFromEvidence(item.draft, check.evidence));
      case "answerSheet":
        return setAnswerSheet(true);
      case "optionImages":
        return setOriginalImages(true);
      case "stem":
        if (editable && !busy && !dirty)
          void saveDraft(item, { ...item.draft, title: check.title }, {});
        return;
      case "compare":
        return setCompare(check.match);
      case "edit":
        return setEditing(true);
      case "moveImage":
        return setMode("move");
      case "duplicateDecision":
        if (check.decision === "SKIP") return void decide("EXCLUDE", "SKIP");
        setDuplicate({ id: item.id, value: check.decision });
    }
  }

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (
        !item ||
        busy ||
        dirty ||
        event.repeat ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        (event.target as HTMLElement | null)?.closest(
          "input,textarea,select,button,a,[contenteditable],[role=dialog]",
        ) ||
        document.querySelector('[role="dialog"][data-state="open"]')
      )
        return;
      const key = event.key.toLowerCase();
      const editable =
        item.reviewStatus === "PENDING" || item.reviewStatus === "HELD";
      if (key === "j" && item.nextId) void move(item.nextId);
      else if (key === "k" && item.prevId) void move(item.prevId);
      else if (key === "e" && item.reviewStatus !== "REGISTERED")
        setEditing(true);
      else if (key === "h" && editable && item.support === "SUPPORTED")
        void decide("HOLD");
      else if (key === "x" && editable) void decide("EXCLUDE");
      else if ((key === "a" || key === "enter") && editable && !blockers)
        void decide("APPROVE");
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [blockers, busy, decide, dirty, item, move]);

  return (
    <section
      className="@container/review grid min-w-0 gap-4"
      aria-label="문제 확인·등록"
    >
      <ReviewTopBar
        bucket={bucket}
        counts={list.data?.counts}
        position={item?.position}
        onBucket={(next) => {
          if (next !== bucket && !busy && !dirty) {
            setSplitMode(false);
            setMode(null);
            bucketTo(next);
          }
        }}
        onList={() => setListOpen(true)}
        onHelp={() => setGuideOpen((open) => !open)}
      />
      {guideOpen && (
        <ReviewGuide
          dismiss={() => {
            try {
              localStorage.setItem(guideKey, "true");
            } catch {
              /* Keep it closed for this visit. */
            }
            setGuideOpen(false);
          }}
        />
      )}
      {bucket === "todo" && (
        <BulkConfirmBanner
          jobId={job.id}
          count={list.data?.counts.todoClean ?? 0}
          disabled={busy || dirty}
          refresh={refresh}
        />
      )}
      {listOpen && (
        <ItemListSheet
          jobId={job.id}
          bucket={bucket}
          itemId={itemId}
          open={listOpen}
          onClose={() => setListOpen(false)}
          onPick={(id) => void move(id)}
        />
      )}
      {(list.error || active.error) && (
        <div role="alert" className={cn(importPanel, "space-y-2 p-4 text-sm")}>
          <p>
            문제 정보를 불러오지 못했어요.{" "}
            {(active.error ?? list.error)?.message}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void Promise.allSettled([list.mutate(), active.mutate()])
            }
          >
            다시 불러오기
          </Button>
        </div>
      )}
      {!item && !active.error && !list.error && (
        <div className={cn(importPanel, "p-6 text-sm")} role="status">
          {list.isLoading || active.isLoading || list.data?.items.length
            ? "문제를 불러오는 중이에요."
            : bucket === "todo"
              ? "확인이 필요한 문제를 모두 봤어요."
              : "이 묶음에는 문제가 없어요."}
        </div>
      )}
      {item && (
        <>
          <ReviewChecks
            checks={checks}
            disabled={!editable || busy || dirty}
            onAction={action}
            assign={(unitId) => void saveDraft(item, item.draft, { unitId })}
          />
          <div className="grid min-w-0 items-start gap-4 @min-[65rem]/review:grid-cols-2">
            <ReviewSource
              item={item}
              jobId={job.id}
              onSplit={
                splitMode
                  ? (id) => {
                      setSplitNumber("");
                      setSplitAt(id);
                    }
                  : undefined
              }
              cancelSplit={() => setSplitMode(false)}
            />
            <ReviewResult
              item={item}
              jobId={job.id}
              onEdit={editable ? () => setEditing(true) : undefined}
              busy={busy || dirty}
              multiple={multiItem === item.id}
              onMultiple={
                editable
                  ? (value) => setMultiItem(value ? item.id : null)
                  : undefined
              }
              onPick={
                editable
                  ? (index) => {
                      const next = pickAnswer(
                        item.draft,
                        index,
                        multiItem === item.id,
                      );
                      if (!next) {
                        toast.info("정답을 하나 이상 남겨 주세요.");
                        return;
                      }
                      void setAnswer(
                        next,
                        item.draft.type === "TRUE_FALSE"
                          ? index
                            ? "X"
                            : "O"
                          : choiceMarker(index + 1),
                      );
                    }
                  : undefined
              }
            />
          </div>
          <ReviewActions
            item={item}
            blockers={blockers}
            busy={busy}
            dirty={dirty}
            move={(id) => void move(id)}
            decide={(action) => void decide(action)}
            structure={
              editable && (
                <StructureMenu
                  key={item.id}
                  jobId={job.id}
                  item={item}
                  groups={job.groups ?? []}
                  mode={mode}
                  setMode={setMode}
                  onSplit={() => {
                    setMode(null);
                    setSplitMode(true);
                  }}
                  refresh={refresh}
                  disabled={busy || dirty}
                />
              )
            }
          />
          <AnswerSheetDialog
            key={item.id}
            item={item}
            jobId={job.id}
            open={answerSheet}
            onClose={() => setAnswerSheet(false)}
          />
          <DuplicateCompareDialog
            item={item}
            match={compare}
            onClose={() => setCompare(null)}
          />
          {originalImages && (
            <OriginalOptions
              jobId={job.id}
              item={item}
              onClose={() => setOriginalImages(false)}
            />
          )}
          {editing && (
            <Sheet
              open={editing}
              onOpenChange={(open) => {
                if (!open) void closeEditor();
              }}
            >
              <SheetContent className="w-full gap-0 sm:max-w-xl">
                <SheetHeader>
                  <SheetTitle>문제 고치기</SheetTitle>
                  <SheetDescription>
                    원본과 맞는 글, 보기, 정답을 저장할 수 있어요.
                  </SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5">
                  <ItemEditor
                    key={item.id}
                    jobId={job.id}
                    item={item}
                    onDirty={reportDirty}
                    onSaved={() => {
                      setEditing(false);
                      void refresh();
                    }}
                  />
                </div>
              </SheetContent>
            </Sheet>
          )}
          <Dialog
            open={!!splitAt}
            onOpenChange={(open) => {
              if (!open && !busy) setSplitAt(null);
            }}
          >
            <DialogContent>
              <DialogTitle>새 문제의 원본 번호를 적어 주세요</DialogTitle>
              <DialogDescription>
                선택한 위치 뒤의 내용으로 새 문제를 만들어요. 나눈 뒤 정답을
                다시 확인해야 해요.
              </DialogDescription>
              <form
                className="grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void split();
                }}
              >
                <Input
                  aria-label="새 문제 원본 번호"
                  placeholder="예: 12"
                  value={splitNumber}
                  maxLength={20}
                  onChange={(event) => setSplitNumber(event.target.value)}
                />
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setSplitAt(null)}
                  >
                    취소
                  </Button>
                  <Button type="submit" disabled={busy || !splitNumber.trim()}>
                    나누기
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </>
      )}
      <RegisterBar
        job={job}
        refresh={refresh}
        disabled={busy || dirty}
        onPendingChange={onPendingChange}
      />
      {dialog}
    </section>
  );
}

function OriginalOptions({
  jobId,
  item,
  onClose,
}: {
  jobId: number;
  item: ImportItem;
  onClose: () => void;
}) {
  const allowed = item.issues.find(({ code }) => code === "TYPE_CONVERTED")
    ?.data?.optionAssetIds;
  const assets = Array.isArray(allowed)
    ? item.assets.filter(({ id }) => allowed.includes(id))
    : [];
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
        <DialogTitle>원래 보기 그림</DialogTitle>
        <DialogDescription>
          그림의 글자와 오른쪽에서 본 보기가 같은지 확인해 주세요.
        </DialogDescription>
        {assets.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {assets.map((asset) => (
              <SignedImage
                key={asset.id}
                jobId={jobId}
                asset={asset}
                label="원래 보기 그림"
              />
            ))}
          </div>
        ) : (
          <ReviewSource jobId={jobId} item={item} />
        )}
      </DialogContent>
    </Dialog>
  );
}
