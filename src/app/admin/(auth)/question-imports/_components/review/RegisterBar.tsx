"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import useSWR, { mutate as invalidate } from "swr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  importGet,
  importMutate,
  importPath,
  ImportRequestError,
} from "@/lib/http/apis/admin/question-import";
import type { ImportJob } from "@/lib/http/apis/dtos/admin/question-import/question-import";
import { cn } from "@/lib/utils";
import { createRequestKey } from "@/utils/request-key";
import { CommitHistory } from "../CommitHistory";
import { importPanel } from "../ImportPage";
import {
  buildRegistrationRequests,
  currentRegistrationItems,
  registrationStorageKey,
  type RegistrationItem,
  type RegistrationRequest,
} from "./registration-batches";
import { registerLabel } from "./review-labels";

interface Summary {
  approved: number;
  byUnit: {
    unitId: number | null;
    name: string;
    count: number;
    isNew: boolean;
  }[];
  newUnits: string[];
  warnings: number[];
  blockers: number[];
  items: RegistrationItem[];
  metrics: {
    expected?: number;
    found?: number;
    conflicts: number;
    edited: number;
    meanReviewMs: number | null;
  };
}
interface Receipt {
  count: number;
  skippedItemIds?: number[];
  remaining?: { held: number; pending: number; approved: number };
}
type Progress =
  | { mode: "recover" }
  | { mode: "register"; index: number; total: number };

/** 탭을 닫았다 다시 연 경우에도 "조금 전" 등록을 알려 주는 시간 */
const RECENT_COMMIT_MS = 10 * 60 * 1000;

/**
 * 등록 중 안내. 묶음이 하나면 서버가 브라우저 연결과 상관없이 끝까지 처리하므로
 * 나가도 된다고 알린다. 묶음이 여럿이면 다음 묶음은 브라우저가 보내므로 화면을 지켜 달라고 한다.
 */
function progressText(progress: Progress) {
  if (progress.mode === "recover")
    return {
      title: "등록 결과를 확인하는 중이에요.",
      body: "잠시만 기다려 주세요.",
    };
  if (progress.total > 1)
    return {
      title: `문제가 많아 ${progress.total}번에 나눠 등록해요 (${progress.index}/${progress.total}).`,
      body: "끝날 때까지 이 화면에 있어 주세요. 지금 나가면 여기까지만 등록돼요.",
    };
  return {
    title: "문제를 등록하는 중이에요.",
    body: "다른 화면으로 가도 등록은 계속돼요. 돌아오면 결과를 알려 드려요.",
  };
}

function remainingLines(remaining?: Receipt["remaining"]) {
  if (!remaining) return [];
  return [
    remaining.pending > 0 &&
      `아직 확인하지 않은 문제가 ${remaining.pending}개 있어요.`,
    remaining.held > 0 && `나중에 보기로 한 문제가 ${remaining.held}개 있어요.`,
    remaining.approved > 0 &&
      `확인은 끝났지만 아직 등록하지 않은 문제가 ${remaining.approved}개 있어요.`,
  ].filter((line): line is string => Boolean(line));
}

export function RegisterBar({
  job,
  refresh,
  disabled = false,
  onPendingChange,
}: {
  job: ImportJob;
  refresh: () => Promise<void>;
  disabled?: boolean;
  onPendingChange?: (pending: boolean) => void;
}) {
  const path = `${importPath}/${job.id}`;
  const storageKey = registrationStorageKey(job.id);
  const summary = useSWR<Summary>(`${path}/summary`, importGet);
  const { data, mutate: reloadSummary } = summary;
  const inFlight = useRef(false);
  const attempted = useRef("");
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<RegistrationRequest | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [openedAt] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [failure, setFailure] = useState("");
  const [result, setResult] = useState<{
    count: number;
    recheck: number;
    remaining?: Receipt["remaining"];
  } | null>(null);

  const persist = useCallback(
    (request: RegistrationRequest | null) => {
      setPending(request);
      onPendingChange?.(Boolean(request));
      try {
        if (request)
          sessionStorage.setItem(storageKey, JSON.stringify(request));
        else sessionStorage.removeItem(storageKey);
      } catch {
        /* A retry is still available in memory. */
      }
    },
    [onPendingChange, storageKey],
  );

  const run = useCallback(
    async (requests: RegistrationRequest[], recovery: boolean) => {
      if (inFlight.current || !requests.length) return;
      inFlight.current = true;
      setOpen(false);
      setFailure("");
      setProgress(
        recovery
          ? { mode: "recover" }
          : { mode: "register", index: 1, total: requests.length },
      );
      let count = 0;
      let recheck = 0;
      let remaining: Receipt["remaining"];
      let latest: Summary | undefined;
      try {
        for (const [index, batch] of requests.entries()) {
          const items =
            index === 0
              ? batch.items
              : currentRegistrationItems(batch.items, latest?.items ?? []);
          recheck += batch.items.length - items.length;
          if (!items.length) continue;
          if (!recovery)
            setProgress({
              mode: "register",
              index: index + 1,
              total: requests.length,
            });
          const request = { ...batch, items };
          persist(request);
          const receipt = await importMutate<Receipt>(
            `${path}/commits`,
            "post",
            request,
          );
          persist(null);
          count += receipt.count;
          recheck += receipt.skippedItemIds?.length ?? 0;
          remaining = receipt.remaining;
          setResult({ count, recheck, remaining });
          if (index + 1 < requests.length) latest = await reloadSummary();
        }
        setResult({ count, recheck, remaining });
        toast.success(`${count}문제를 등록했어요.`);
      } catch (error) {
        if (
          error instanceof ImportRequestError &&
          error.code >= 4000 &&
          error.code < 5000
        ) {
          persist(null);
          setFailure(error.message);
        } else {
          setFailure(
            "등록을 끝까지 마치지 못했어요. 남은 문제를 확인한 뒤 다시 등록해 주세요.",
          );
        }
      } finally {
        await Promise.allSettled([
          reloadSummary(),
          refresh(),
          invalidate(
            (key) =>
              typeof key === "string" &&
              (key.startsWith("/admin/questions") ||
                key.startsWith("/admin/units")),
          ),
        ]);
        setProgress(null);
        inFlight.current = false;
      }
    },
    [path, persist, refresh, reloadSummary],
  );

  useEffect(() => {
    if (attempted.current === storageKey) return;
    attempted.current = storageKey;
    try {
      const raw = sessionStorage.getItem(storageKey);
      const saved = raw ? (JSON.parse(raw) as RegistrationRequest) : null;
      if (saved?.requestKey && Array.isArray(saved.items) && saved.items.length)
        void run([saved], true);
    } catch {
      /* A bad local snapshot is ignored. */
    }
    setReady(true);
  }, [run, storageKey]);

  const approved = data?.approved ?? 0;
  const warnings = data?.warnings.length ?? 0;
  const blockers = data?.blockers.length ?? 0;
  const lastCommit = job.commits.at(-1);
  const recent =
    !result &&
    !pending &&
    lastCommit &&
    openedAt - new Date(lastCommit.createdAt).getTime() < RECENT_COMMIT_MS
      ? lastCommit
      : null;
  const notice = progress ? progressText(progress) : null;
  return (
    <div className="grid gap-4" aria-label="문제 등록">
      <section className={cn(importPanel, "grid gap-3 p-4 sm:p-5")}>
        {notice ? (
          <div
            role="status"
            className="flex gap-3 rounded-lg border border-indigo-300 p-4 dark:border-indigo-700"
          >
            <Loader2
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-indigo-700 motion-safe:animate-spin dark:text-indigo-300"
            />
            <div className="space-y-1">
              <p className="font-semibold">{notice.title}</p>
              <p className="text-sm">{notice.body}</p>
            </div>
          </div>
        ) : pending ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="alert" className="space-y-1">
              <p className="font-semibold">등록을 마쳤는지 확인하지 못했어요.</p>
              <p className="text-sm">
                잠시 뒤 [다시 등록]을 눌러 주세요. 이미 등록된 문제가 두 번
                들어가지는 않아요.
              </p>
            </div>
            <Button variant="outline" onClick={() => void run([pending], true)}>
              다시 등록
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                {approved
                  ? `확인 완료한 ${approved}문제를 지금 등록할 수 있어요.`
                  : "확인 완료한 문제가 생기면 여기서 등록할 수 있어요."}
              </p>
              {!!approved && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={!ready || disabled || blockers > 0}
                  onClick={() => {
                    setAccepted(false);
                    setOpen(true);
                  }}
                >
                  {registerLabel(approved)}
                </Button>
              )}
            </div>
            {blockers > 0 && (
              <p className="text-xs text-muted-foreground">
                확인 완료 묶음에서 오류가 있는 문제 {blockers}개를 다시 확인해
                주세요.
              </p>
            )}
            {approved > 0 && disabled && (
              <p className="text-xs text-muted-foreground">
                현재 문제의 수정이나 저장을 먼저 마쳐 주세요.
              </p>
            )}
            {!ready && approved > 0 && (
              <p className="text-xs text-muted-foreground">
                이전 등록 요청을 확인하는 중이에요.
              </p>
            )}
            {failure && (
              <div role="alert" className="space-y-1 text-sm text-destructive">
                <p className="font-semibold">등록하지 못했어요.</p>
                <p>{failure}</p>
              </div>
            )}
          </>
        )}
        {summary.error && !progress && (
          <p role="alert" className="text-sm text-destructive">
            등록 대기 수를 불러오지 못했어요.{" "}
            <Button
              variant="link"
              size="sm"
              onClick={() => void reloadSummary()}
            >
              다시 불러오기
            </Button>
          </p>
        )}
        {(result || recent) && !progress && (
          <div className="space-y-1 border-t pt-3 text-sm" role="status">
            <p className="font-semibold">
              {result
                ? `${result.count}문제를 등록했어요.`
                : `조금 전에 ${recent?.result.count ?? 0}문제를 등록했어요.`}{" "}
              <Link
                className="font-normal underline underline-offset-4"
                href={`/admin/questions?sourceImportJobId=${job.id}`}
              >
                등록된 문제 보기
              </Link>
            </p>
            {!!result?.recheck && (
              <p className="text-muted-foreground">
                내용이 달라진 문제 {result.recheck}개는 등록하지 않았어요. 다시
                확인해 주세요.
              </p>
            )}
            {remainingLines(result?.remaining).map((line) => (
              <p key={line} className="text-muted-foreground">
                {line}
              </p>
            ))}
          </div>
        )}
        {data && !progress && (
          <details className="border-t pt-3 text-xs text-muted-foreground">
            <summary className="cursor-pointer">자세히</summary>
            <p className="mt-2">
              정답표에서 찾은 문제 {data.metrics.expected ?? "–"} · 분석한 문제{" "}
              {data.metrics.found ?? "–"} · 정답 불일치 {data.metrics.conflicts}{" "}
              · 직접 고친 문제 {data.metrics.edited}
              {data.metrics.meanReviewMs == null
                ? ""
                : ` · 평균 확인 ${Math.round(data.metrics.meanReviewMs / 1000)}초`}
            </p>
          </details>
        )}
      </section>
      <CommitHistory commits={job.commits} jobId={job.id} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{registerLabel(approved)}</DialogTitle>
          <DialogDescription>
            확인 완료한 {approved}문제를 등록해요. 잠시 빼 두려면 해당 문제에서
            ‘다시 확인하기’를 눌러 주세요.
          </DialogDescription>
          <ul className="max-h-60 space-y-1 overflow-y-auto text-sm">
            {data?.byUnit.map((unit) => (
              <li key={unit.unitId ?? unit.name}>
                {unit.name} · {unit.count}문제
                {unit.isNew ? " (새 능력단위)" : ""}
              </li>
            ))}
          </ul>
          {!!data?.newUnits.length && (
            <p className="text-sm">
              새로 만드는 능력단위 · {data.newUnits.join(", ")}
            </p>
          )}
          {!!warnings && (
            <label className="flex items-start gap-2 text-sm">
              <input
                className="mt-1"
                type="checkbox"
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
              />{" "}
              경고가 있는 문제 {warnings}개의 내용을 확인했습니다.
            </label>
          )}
          {!!warnings && !accepted && (
            <p className="text-xs text-muted-foreground">
              등록하려면 경고 확인란을 눌러 주세요.
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              취소
            </Button>
            <Button
              type="button"
              disabled={
                !approved || !!blockers || disabled || (!!warnings && !accepted)
              }
              onClick={() =>
                void run(
                  buildRegistrationRequests(
                    data?.items ?? [],
                    accepted,
                    createRequestKey,
                  ),
                  false,
                )
              }
            >
              등록하기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function CompletedImport({ job }: { job: ImportJob }) {
  const registered =
    job.stats?.registered ??
    job.commits.reduce((count, commit) => count + commit.result.count, 0);
  return (
    <section className="grid gap-4" aria-label="가져오기 결과">
      <div className={cn(importPanel, "space-y-2 p-4 sm:p-5")}>
        <h2 className="font-semibold">가져오기 결과</h2>
        <p className="text-sm">
          등록된 문제 {registered}개
          {job.stats?.found === undefined
            ? ""
            : ` · 분석한 문제 ${job.stats.found}개`}
        </p>
      </div>
      <CommitHistory commits={job.commits} jobId={job.id} />
    </section>
  );
}
