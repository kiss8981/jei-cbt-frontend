"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Files,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  runningImportStates,
  useQuestionImportJobs,
} from "@/app/admin/_hooks/apis/useQuestionImport";
import {
  importMutate,
  importPath,
} from "@/lib/http/apis/admin/question-import";
import {
  statusLabels,
  type ImportJob,
  type JobStatus,
} from "@/lib/http/apis/dtos/admin/question-import/question-import";
import { cn } from "@/lib/utils";
import { AiStatusBanner } from "./AiStatusBanner";
import { useImportConfirm } from "./useImportConfirm";
import {
  ImportPage,
  ImportPageHeader,
  ImportStatusBadge,
  importPanel,
} from "./ImportPage";

const pageSize = 20;

function JobRow({
  job,
  remove,
}: {
  job: ImportJob;
  remove: (job: ImportJob) => void;
}) {
  const active = runningImportStates.includes(job.status);
  const canRemove =
    job.status !== "COMPLETED" && !job.stats?.registered && !active;
  const action = job.status === "REVIEW_READY" ? "검토하기" : "상세 보기";

  return (
    <li className="grid min-w-0 gap-4 px-4 py-5 sm:px-6 @min-[31rem]/jobs:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] @min-[58rem]/jobs:grid-cols-[minmax(0,1.7fr)_minmax(0,.8fr)_minmax(0,1.1fr)_minmax(0,.7fr)_9.5rem] @min-[58rem]/jobs:items-center">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 dark:border-border dark:text-slate-300">
          <FileText aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="[overflow-wrap:anywhere] text-sm leading-snug font-semibold">
            {job.originalName}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {job.fileType} · {job.uploader ?? job.adminId}
          </p>
        </div>
      </div>
      <div className="min-w-0 space-y-1.5">
        <ImportStatusBadge status={job.status} />
        {active && job.progress && (
          <p className="text-xs text-muted-foreground tabular-nums">
            {job.progress.done}/{job.progress.total} ·{" "}
            <span className="[overflow-wrap:anywhere]">
              {job.progress.message}
            </span>
          </p>
        )}
      </div>
      <dl className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2 text-sm tabular-nums">
        {[
          ["추출", job.stats?.found],
          ["등록 불가", job.stats?.unsupported],
          ["등록", job.stats?.registered ?? 0],
        ].map(([label, count]) => (
          <div key={label} className="min-w-0">
            <dt className="break-keep text-xs text-muted-foreground">
              {label}
            </dt>
            <dd className="mt-0.5 font-semibold">{count ?? "—"}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground tabular-nums">
        <span className="block text-xs">보관 만료</span>
        <time dateTime={job.expiresAt}>
          {new Date(job.expiresAt).toLocaleDateString("ko-KR")}
        </time>
      </p>
      <div className="flex flex-wrap items-center gap-2 @min-[31rem]/jobs:col-span-2 @min-[58rem]/jobs:col-span-1 @min-[58rem]/jobs:justify-end">
        <Button
          variant="outline"
          asChild
          className="text-indigo-800 @min-[58rem]/jobs:min-w-26 dark:text-indigo-200"
        >
          <Link
            href={`${importPath}/${job.id}`}
            aria-label={`${job.originalName} ${action}`}
          >
            {action}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        {canRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`${job.originalName} 삭제`}
            title="작업 삭제"
            className="text-muted-foreground hover:text-rose-800 dark:hover:text-rose-200"
            onClick={() => remove(job)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        )}
        {!canRemove && (
          <span
            aria-hidden="true"
            className="hidden size-9 @min-[58rem]/jobs:block"
          />
        )}
      </div>
    </li>
  );
}

export function ImportJobsTable() {
  const [page, setPage] = useState(1);
  const [mine, setMine] = useState(false);
  const [filter, setFilter] = useState<JobStatus>();
  const jobs = useQuestionImportJobs(page, mine, filter);
  const { confirm, dialog } = useImportConfirm();
  const total = jobs.data?.totalCount;
  const filtered = mine || Boolean(filter);

  async function remove(job: ImportJob) {
    if (
      !(await confirm({
        title: "가져오기 작업을 삭제할까요?",
        detail: `‘${job.originalName}’의 분석과 검토 기록을 삭제합니다.`,
        action: "삭제하기",
        destructive: true,
      }))
    )
      return;
    try {
      await importMutate(`${importPath}/${job.id}`, "delete");
      await jobs.mutate();
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  return (
    <ImportPage>
      <ImportPageHeader
        title="AI 문제 가져오기"
        description="문제지를 분석하고, 검토한 문항을 문제 은행에 등록하세요."
      >
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link href={`${importPath}/new`}>
            <Plus aria-hidden="true" />
            새로 가져오기
          </Link>
        </Button>
      </ImportPageHeader>
      <AiStatusBanner />
      <section
        aria-labelledby="import-jobs-heading"
        className={cn(importPanel, "@container/jobs")}
      >
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6 dark:border-border">
          <div className="flex items-baseline gap-2">
            <h2 id="import-jobs-heading" className="text-lg font-semibold">
              가져오기 작업
            </h2>
            {total !== undefined && (
              <span className="text-sm text-muted-foreground tabular-nums">
                {total.toLocaleString("ko-KR")}건
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-4 accent-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                checked={mine}
                onChange={(event) => {
                  setMine(event.target.checked);
                  setPage(1);
                }}
              />
              내 작업만
            </label>
            <select
              aria-label="작업 상태"
              className="min-h-10 max-w-full rounded-lg border border-slate-400 px-3 text-base focus-visible:outline-2 focus-visible:outline-indigo-600 sm:text-sm dark:border-slate-500"
              value={filter ?? ""}
              onChange={(event) => {
                setFilter(
                  (event.target.value || undefined) as JobStatus | undefined,
                );
                setPage(1);
              }}
            >
              <option value="">모든 상태</option>
              {Object.entries(statusLabels).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </header>
        {jobs.error ? (
          <div
            role="alert"
            className="grid justify-items-start gap-3 p-5 sm:p-6"
          >
            <p className="text-sm text-destructive">
              작업 목록을 불러오지 못했습니다. {jobs.error.message}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void jobs.mutate().catch(() => undefined)}
            >
              다시 불러오기
            </Button>
          </div>
        ) : jobs.isLoading ? (
          <p
            role="status"
            className="p-8 text-center text-sm text-muted-foreground"
          >
            가져오기 작업을 불러오는 중입니다.
          </p>
        ) : jobs.data?.items.length ? (
          <ul
            role="list"
            className="divide-y divide-slate-200 dark:divide-border"
          >
            {jobs.data.items.map((job) => (
              <JobRow
                key={job.id}
                job={job}
                remove={(selected) => void remove(selected)}
              />
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-center gap-3 px-5 py-12 text-center sm:py-16">
            <span className="grid size-12 place-items-center rounded-xl border border-indigo-200 text-indigo-800 dark:border-indigo-700 dark:text-indigo-200">
              <Files aria-hidden="true" className="size-6" />
            </span>
            <p className="font-semibold">
              {filtered
                ? "조건에 맞는 작업이 없어요"
                : "아직 가져온 문제지가 없어요"}
            </p>
            <p className="text-sm text-muted-foreground">
              {filtered
                ? "필터를 바꿔 다시 찾아보세요."
                : "새로 가져오기를 눌러 HWPX 또는 PDF 문제지를 올려보세요."}
            </p>
          </div>
        )}
        {total !== undefined && (total > pageSize || page > 1) && (
          <nav
            className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-4 py-3 text-sm tabular-nums sm:px-6 dark:border-border"
            aria-label="작업 목록 페이지"
          >
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft aria-hidden="true" /> 이전
            </Button>
            <span>
              {page} / {Math.max(1, Math.ceil(total / pageSize))}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page * pageSize >= total}
              onClick={() => setPage(page + 1)}
            >
              다음 <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        )}
      </section>
      {dialog}
    </ImportPage>
  );
}
