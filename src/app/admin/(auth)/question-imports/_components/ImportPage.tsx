import type { MouseEventHandler, ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CircleAlert,
  CircleCheck,
  Clock3,
  FileText,
  ScanText,
} from "lucide-react";
import { importPath } from "@/lib/http/apis/admin/question-import";
import {
  statusLabels,
  type JobStatus,
} from "@/lib/http/apis/dtos/admin/question-import/question-import";
import { cn } from "@/lib/utils";

export const importPanel =
  "min-w-0 rounded-xl border border-slate-200 text-card-foreground dark:border-border";

export function ImportPage({ children }: { children: ReactNode }) {
  return (
    <div className="-m-4 min-h-[calc(100dvh-4rem)] min-w-0">
      <div className="mx-auto grid w-full max-w-[90rem] min-w-0 gap-6 px-4 py-6 sm:px-7 sm:py-8 xl:px-10">
        {children}
      </div>
    </div>
  );
}

export function ImportPageHeader({
  title,
  description,
  children,
  back = false,
  onBack,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  back?: boolean;
  onBack?: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <header className="grid min-w-0 gap-4">
      {back && (
        <Link
          href={importPath}
          onClick={onBack}
          className="inline-flex min-h-9 w-fit items-center gap-2 rounded-md text-sm font-medium text-slate-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-slate-300"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          가져오기 목록
        </Link>
      )}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-indigo-200 text-indigo-800 sm:size-12 dark:border-indigo-700 dark:text-indigo-200">
            <ScanText aria-hidden="true" className="size-6" />
          </span>
          <div className="min-w-0">
            <h1 className="[overflow-wrap:anywhere] text-2xl leading-tight font-bold tracking-[-0.02em] sm:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mt-1.5 max-w-[65ch] [overflow-wrap:anywhere] text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        </div>
        {children}
      </div>
    </header>
  );
}

const activeStatuses = new Set<JobStatus>([
  "EXTRACTING",
  "ANALYZING",
  "MATCHING",
]);

export function ImportStatusBadge({ status }: { status: JobStatus }) {
  const ready = status === "REVIEW_READY" || status === "COMPLETED";
  const active = activeStatuses.has(status);
  const waiting = status === "WAITING_AI" || status === "QUEUED";
  const failed = status === "FAILED";
  const Icon = ready
    ? CircleCheck
    : active
      ? ScanText
      : waiting
        ? Clock3
        : failed
          ? CircleAlert
          : FileText;
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
        ready &&
          "border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-200",
        active &&
          "border-indigo-300 text-indigo-800 dark:border-indigo-700 dark:text-indigo-200",
        waiting &&
          "border-amber-300 text-amber-900 dark:border-amber-700 dark:text-amber-200",
        failed &&
          "border-rose-300 text-rose-800 dark:border-rose-700 dark:text-rose-200",
        !ready &&
          !active &&
          !waiting &&
          !failed &&
          "border-border text-foreground/80",
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {statusLabels[status]}
    </span>
  );
}
