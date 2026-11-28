"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CircleAlert,
  Clock3,
  FileSearch,
  FileText,
  ListChecks,
  ListTree,
  MoreHorizontal,
  Play,
  RotateCw,
  ScanText,
  Shapes,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  runningImportStates,
  useQuestionImport,
} from "@/app/admin/_hooks/apis/useQuestionImport";
import {
  importJobAction,
  importPath,
} from "@/lib/http/apis/admin/question-import";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { AiStatusBanner } from "./AiStatusBanner";
import { CompletedImport } from "./review/RegisterBar";
import { finishLabel } from "./review/review-labels";
import { registrationStorageKey } from "./review/registration-batches";
import { useImportConfirm } from "./useImportConfirm";
import {
  ImportPage,
  ImportPageHeader,
  ImportStatusBadge,
  importPanel,
} from "./ImportPage";
import { ImportStepper } from "./ImportStepper";
import {
  friendlyImportMessage,
  importStageText,
  importStages,
} from "@/lib/http/apis/admin/question-import-messages";

const stepIcons = {
  EXTRACT: FileText,
  OUTLINE: ListTree,
  SEGMENT: ScanText,
  ANSWERS: ListChecks,
  CONVERT: Shapes,
  MATCH: FileSearch,
};
const steps = importStages.map((stage) => ({
  ...stage,
  icon: stepIcons[stage.code],
}));

export function ImportProgress({ id }: { id: number }) {
  const { data: job, error, mutate, isLoading } = useQuestionImport(id);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const { confirm, dialog } = useImportConfirm();
  const router = useRouter();
  async function act(action: "start" | "cancel" | "retry" | "complete") {
    if (
      action === "cancel" &&
      !(await confirm({
        title: "분석을 취소할까요?",
        detail: "진행 중인 분석을 멈춰요.",
        action: "분석 취소",
        destructive: true,
      }))
    )
      return;
    if (action === "complete") {
      let recovering = pending;
      try {
        recovering ||= !!sessionStorage.getItem(registrationStorageKey(id));
      } catch {
        /* In-memory state is sufficient here. */
      }
      if (recovering || dirty) {
        toast.info("진행 중인 등록 결과와 저장할 내용을 먼저 확인해 주세요.");
        return;
      }
      if (
        !(await confirm({
          title: "이 가져오기를 끝낼까요?",
          detail:
            "아직 등록하지 않은 문제는 문제 목록에 들어가지 않아요. 이미 등록한 문제와 등록 내역은 그대로 보여요.",
          action: finishLabel,
        }))
      )
        return;
    }
    setBusy(true);
    try {
      await importJobAction(id, action);
      await mutate();
    } catch (cause) {
      toast.error((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const currentStep = steps.findIndex(({ code }) => code === job?.stage);
  const running = job && runningImportStates.includes(job.status);
  const canRetry = job?.status === "FAILED" || job?.status === "WAITING_AI";
  const reload = async () => {
    await mutate();
  };

  return (
    <ImportPage>
      <ImportPageHeader
        back
        onBack={
          dirty
            ? (event) => {
                event.preventDefault();
                void confirm({
                  title: "저장하지 않은 수정을 취소할까요?",
                  detail: "목록으로 돌아가면 저장하지 않은 수정이 사라져요.",
                  action: "목록으로 이동",
                }).then((allowed) => {
                  if (allowed) router.push(importPath);
                });
              }
            : undefined
        }
        title={job?.originalName ?? "가져오기"}
        description={
          job?.answerFileName ? `정답지 · ${job.answerFileName}` : undefined
        }
      >
        {job && (
          <div className="flex items-center gap-2">
            <ImportStatusBadge status={job.status} />
            {job.status === "REVIEW_READY" && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="이 가져오기로 할 수 있는 일 더 보기"
                  >
                    <MoreHorizontal aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    disabled={busy}
                    onSelect={() => void act("complete")}
                  >
                    {finishLabel}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        )}
      </ImportPageHeader>
      <AiStatusBanner />
      {error && (
        <div
          role="alert"
          className={cn(importPanel, "grid justify-items-start gap-3 p-5")}
        >
          <p className="text-sm text-destructive">
            가져오기를 불러오지 못했어요. {error.message}
          </p>
          <Button
            variant="outline"
            onClick={() => void mutate().catch(() => undefined)}
          >
            다시 불러오기
          </Button>
        </div>
      )}
      {isLoading && (
        <p
          role="status"
          className={cn(importPanel, "p-6 text-sm text-muted-foreground")}
        >
          불러오는 중이에요…
        </p>
      )}
      {!job && !isLoading && !error && (
        <p className={cn(importPanel, "p-6 text-sm")}>
          이 가져오기를 찾을 수 없어요. 가져오기 목록에서 다시 골라 주세요.
        </p>
      )}
      {job &&
        (job.status === "REVIEW_READY" ? (
          <ImportStepper
            key={job.id}
            job={job}
            reload={reload}
            onPendingChange={setPending}
            onDirty={setDirty}
          />
        ) : ["COMPLETED", "EXPIRED"].includes(job.status) ? (
          <CompletedImport job={job} />
        ) : (
          <section
            aria-labelledby="import-progress-title"
            className={cn(importPanel, "@container/progress")}
          >
            <div className="grid gap-5 p-4 sm:p-6 lg:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="import-progress-title"
                  className="text-lg font-semibold"
                >
                  분석 진행 상황
                </h2>
                {job.startedAt && (
                  <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground tabular-nums">
                    <Clock3 aria-hidden="true" className="size-4" />
                    시작{" "}
                    <time dateTime={job.startedAt}>
                      {new Date(job.startedAt).toLocaleString("ko-KR")}
                    </time>
                  </p>
                )}
              </div>
              {(running || currentStep >= 0) && (
                <ol
                  className="grid gap-2 @min-[46rem]/progress:grid-cols-6"
                  aria-label="분석 단계"
                >
                  {steps.map(({ code, label, icon }, index) => {
                    const done = index < currentStep;
                    const current = index === currentStep;
                    const Icon = done ? Check : icon;
                    return (
                      <li
                        key={code}
                        aria-current={current ? "step" : undefined}
                        className={cn(
                          "flex min-w-0 items-center gap-2.5 rounded-lg border border-slate-200 p-2.5 text-sm dark:border-border",
                          current &&
                            "border-indigo-500 font-semibold text-indigo-900 dark:border-indigo-500 dark:text-indigo-100",
                          !done && !current && "text-muted-foreground",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-7 shrink-0 place-items-center rounded-md",
                            current && "text-indigo-800 dark:text-indigo-200",
                            done && "text-emerald-800 dark:text-emerald-200",
                          )}
                        >
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <span className="break-keep">
                          {label}
                          {done && <span className="sr-only"> 완료</span>}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
              {job.progress && (running || currentStep >= 0) && (
                <div className="grid gap-2.5 rounded-lg border border-slate-200 p-4 dark:border-border">
                  <div
                    className="flex flex-wrap items-baseline justify-between gap-2"
                    role="status"
                  >
                    <p className="text-sm font-medium">
                      {importStageText(
                        job.stage ?? job.progress.stage,
                        job.progress.message,
                      )}
                    </p>
                    <p className="text-sm font-semibold text-indigo-800 tabular-nums dark:text-indigo-200">
                      {job.progress.done} / {job.progress.total} 완료
                    </p>
                  </div>
                  <progress
                    className="h-2 w-full accent-indigo-700 dark:accent-indigo-400"
                    aria-label="현재 분석 단계 진행률"
                    max={Math.max(1, job.progress.total)}
                    value={job.progress.done}
                  />
                </div>
              )}
              {job.status === "CREATED" && (
                <p className="text-sm text-muted-foreground">
                  파일을 다 올렸으면 [분석 시작]을 눌러 주세요.
                </p>
              )}
              {job.status === "CANCELED" && (
                <p className="text-sm text-muted-foreground">
                  분석을 취소했어요. 다시 하려면 가져오기 목록에서 [새로
                  가져오기]를 눌러 주세요.
                </p>
              )}
              {job.errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-amber-300 p-3 text-sm text-amber-950 dark:border-amber-700 dark:text-amber-100"
                >
                  <CircleAlert
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
                    <p>{friendlyImportMessage(job.errorMessage)}</p>
                    {job.resumeAfter && (
                      <p>
                        다시 시작하는 때{" "}
                        <time dateTime={job.resumeAfter}>
                          {new Date(job.resumeAfter).toLocaleString("ko-KR")}
                        </time>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
            {(running || canRetry || job.status === "CREATED") && (
              <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 p-4 sm:px-6 dark:border-border">
                {running && (
                  <p className="text-sm text-muted-foreground">
                    이 화면을 닫아도 분석은 계속돼요. 나중에 다시 열어 보세요.
                  </p>
                )}
                <div className="ms-auto flex flex-wrap items-center gap-2">
                  {running && (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => void act("cancel")}
                    >
                      <Square aria-hidden="true" /> 분석 취소
                    </Button>
                  )}
                  {canRetry && (
                    <Button disabled={busy} onClick={() => void act("retry")}>
                      <RotateCw aria-hidden="true" /> 다시 시도
                    </Button>
                  )}
                  {job.status === "CREATED" && (
                    <Button disabled={busy} onClick={() => void act("start")}>
                      <Play aria-hidden="true" /> 분석 시작
                    </Button>
                  )}
                </div>
              </footer>
            )}
          </section>
        ))}
      {dialog}
    </ImportPage>
  );
}
