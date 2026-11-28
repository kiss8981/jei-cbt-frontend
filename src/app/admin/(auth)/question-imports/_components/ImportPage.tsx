import type { MouseEventHandler, ReactNode } from "react";
import {
  AdminPage,
  AdminPageHeader,
} from "@/app/admin/_components/AdminPage";
import {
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

/** AI 가져오기 화면도 다른 관리자 화면과 같은 틀(여백·너비)을 쓴다. */
export function ImportPage({ children }: { children: ReactNode }) {
  return <AdminPage className="grid">{children}</AdminPage>;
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
    <AdminPageHeader
      title={title}
      description={description}
      back={
        back
          ? { href: importPath, label: "가져오기 목록", onClick: onBack }
          : undefined
      }
    >
      {children}
    </AdminPageHeader>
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
