"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterField } from "@/components/ui/filterField";
import { Pagination } from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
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
import { importStageText } from "@/lib/http/apis/admin/question-import-messages";
import { cn } from "@/lib/utils";
import {
  AdminListBody,
  AdminListSummary,
  listCountText,
} from "@/app/admin/_components/AdminPage";
import {
  AdminTable,
  adminCellClass,
  adminRowClass,
  type AdminColumn,
} from "@/app/admin/_components/AdminTable";
import { AiStatusBanner } from "./AiStatusBanner";
import { useImportConfirm } from "./useImportConfirm";
import {
  ImportPage,
  ImportPageHeader,
  ImportStatusBadge,
  importPanel,
} from "./ImportPage";

const pageSize = 20;
const ALL = "ALL";

const COLUMNS: readonly AdminColumn[] = [
  { key: "file", header: "문제지 파일" },
  { key: "status", header: "상태", className: "w-56" },
  { key: "found", header: "찾은 문제", className: "w-24" },
  { key: "unsupported", header: "등록 불가", className: "w-24" },
  { key: "registered", header: "등록한 문제", className: "w-28" },
  { key: "expires", header: "보관 기한", className: "w-32" },
  { key: "manage", header: "관리", className: "w-44" },
];

const countText = (count: number | null | undefined) =>
  count == null ? "—" : `${count.toLocaleString("ko-KR")}개`;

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
  const action = job.status === "REVIEW_READY" ? "확인하기" : "열기";

  return (
    <TableRow className={adminRowClass}>
      <TableCell className={adminCellClass(0, "whitespace-normal")}>
        <p className="[overflow-wrap:anywhere] font-medium">
          {job.originalName}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {job.fileType}
          {job.uploader && ` · 올린 사람 ${job.uploader}`}
        </p>
      </TableCell>
      <TableCell className={adminCellClass(1, "whitespace-normal")}>
        <ImportStatusBadge status={job.status} />
        {active && job.progress && (
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {job.progress.done}/{job.progress.total} ·{" "}
            <span className="[overflow-wrap:anywhere]">
              {importStageText(job.progress.stage, job.progress.message)}
            </span>
          </p>
        )}
      </TableCell>
      <TableCell className={adminCellClass(2, "tabular-nums")}>
        {countText(job.stats?.found)}
      </TableCell>
      <TableCell className={adminCellClass(3, "tabular-nums")}>
        {countText(job.stats?.unsupported)}
      </TableCell>
      <TableCell className={adminCellClass(4, "tabular-nums")}>
        {countText(job.stats?.registered ?? 0)}
      </TableCell>
      <TableCell className={adminCellClass(5, "tabular-nums")}>
        <time dateTime={job.expiresAt}>
          {new Date(job.expiresAt).toLocaleDateString("ko-KR")}
        </time>
      </TableCell>
      <TableCell className={adminCellClass(6)}>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link
              href={`${importPath}/${job.id}`}
              aria-label={`${job.originalName} ${action}`}
            >
              {action}
            </Link>
          </Button>
          {canRemove && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              aria-label={`${job.originalName} 삭제`}
              onClick={() => remove(job)}
            >
              삭제
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

export function ImportJobsTable() {
  const [page, setPage] = useState(1);
  const [mine, setMine] = useState(false);
  const [filter, setFilter] = useState<JobStatus>();
  const jobs = useQuestionImportJobs(page, mine, filter);
  const { confirm, dialog } = useImportConfirm();
  const total = jobs.data?.totalCount ?? 0;
  const items = jobs.data?.items ?? [];
  const filtered = mine || Boolean(filter);

  async function remove(job: ImportJob) {
    if (
      !(await confirm({
        title: "이 가져오기를 삭제할까요?",
        detail: `‘${job.originalName}’의 분석과 확인 기록이 사라져요.`,
        action: "삭제",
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
        description="문제지 파일을 올리면 AI가 문제를 찾아 줘요. 확인한 뒤 문제로 등록해요."
      >
        <Button asChild>
          <Link href={`${importPath}/new`}>
            <Plus aria-hidden="true" />
            새로 가져오기
          </Link>
        </Button>
      </ImportPageHeader>

      <AiStatusBanner />

      <Card className="m-0 p-0">
        <Table className="overflow-hidden rounded-xl">
          <TableBody>
            <TableRow>
              <FilterField label="상태">
                <Select
                  value={filter ?? ALL}
                  onValueChange={(value) => {
                    setFilter(value === ALL ? undefined : (value as JobStatus));
                    setPage(1);
                  }}
                >
                  <SelectTrigger
                    aria-label="상태"
                    className="w-full border-0 shadow-none"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>전체</SelectItem>
                    {Object.entries(statusLabels).map(([code, label]) => (
                      <SelectItem key={code} value={code}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
              <FilterField label="올린 사람" isLast>
                <Select
                  value={mine ? "MINE" : ALL}
                  onValueChange={(value) => {
                    setMine(value === "MINE");
                    setPage(1);
                  }}
                >
                  <SelectTrigger
                    aria-label="올린 사람"
                    className="w-full border-0 shadow-none"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>전체</SelectItem>
                    <SelectItem value="MINE">내가 올린 것만</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            </TableRow>
          </TableBody>
        </Table>
      </Card>

      <AdminListBody>
        <AdminListSummary
          text={listCountText({
            isLoading: jobs.isLoading,
            error: jobs.error,
            totalCount: total,
            label: "가져온 문제지",
            counter: "건",
          })}
          onReset={
            filtered
              ? () => {
                  setMine(false);
                  setFilter(undefined);
                  setPage(1);
                }
              : undefined
          }
        />
        {jobs.error ? (
          <div
            role="alert"
            className={cn(importPanel, "grid justify-items-start gap-3 p-5")}
          >
            <p className="text-sm text-destructive">{jobs.error.message}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void jobs.mutate().catch(() => undefined)}
            >
              다시 불러오기
            </Button>
          </div>
        ) : (
          <AdminTable
            columns={COLUMNS}
            isLoading={jobs.isLoading}
            isEmpty={!items.length}
            emptyText={
              filtered
                ? "조건에 맞는 문제지가 없어요."
                : "아직 가져온 문제지가 없어요. [새로 가져오기]를 눌러 한글(HWPX)·PDF 문제지를 올려 보세요."
            }
          >
            {items.map((job) => (
              <JobRow
                key={job.id}
                job={job}
                remove={(selected) => void remove(selected)}
              />
            ))}
          </AdminTable>
        )}
      </AdminListBody>

      <Pagination
        totalCount={total}
        isLoading={jobs.isLoading}
        showPageSizeSelector={false}
        useStore={() => ({
          page,
          pageSize,
          setPage,
          setPageSize: () => undefined,
        })}
      />
      {dialog}
    </ImportPage>
  );
}
