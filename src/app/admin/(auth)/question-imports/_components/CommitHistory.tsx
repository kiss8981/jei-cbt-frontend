import Link from "next/link";
import { ArrowUpRight, History } from "lucide-react";
import { ImportCommit } from "@/lib/http/apis/dtos/admin/question-import/question-import";
import { cn } from "@/lib/utils";
import { importPanel } from "./ImportPage";

export function CommitHistory({
  commits,
  jobId,
}: {
  commits: ImportCommit[];
  jobId: number;
}) {
  if (!commits.length) return null;
  return (
    <details className={cn(importPanel, "space-y-4 p-4 sm:p-6")}>
      <summary className="cursor-pointer font-semibold">
        등록 내역 ({commits.length}번,{" "}
        {commits.reduce((count, commit) => count + commit.result.count, 0)}문제)
      </summary>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <History
            aria-hidden="true"
            className="size-5 text-indigo-700 dark:text-indigo-300"
          />{" "}
          등록 내역
        </h2>
        <Link
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-indigo-200"
          href={`/admin/questions?sourceImportJobId=${jobId}`}
        >
          이 작업의 등록 문제 보기
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {commits.map((commit, index) => (
        <details
          className="rounded-lg border p-3 text-sm tabular-nums"
          key={commit.id}
        >
          <summary className="cursor-pointer font-medium">
            {index + 1}번째 등록 · {commit.result.count}문제 ·{" "}
            {new Date(commit.createdAt).toLocaleString("ko-KR")}
          </summary>
          <p className="pt-2 text-xs text-muted-foreground">
            아래 번호는 문제 관리 목록의 No예요.
          </p>
          <ul className="flex flex-wrap gap-3 pt-1">
            {commit.result.questionIds.map((id) => (
              <li key={id}>
                <Link href={`/admin/questions/${id}`} className="underline">
                  문제 {id}
                </Link>
              </li>
            ))}
          </ul>
          {!!commit.result.skippedItemIds.length && (
            <p>
              이미 등록되어 건너뛴 문항 {commit.result.skippedItemIds.length}개
            </p>
          )}
        </details>
      ))}
    </details>
  );
}
