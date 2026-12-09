"use client";

import { useEffect, useState } from "react";
import { useSWRConfig } from "swr";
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
  isRemoving,
}: {
  job: ImportJob;
  remove: (job: ImportJob) => void;
  isRemoving: boolean;
}) {
  const active = runningImportStates.includes(job.status);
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
          {!active && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              aria-label={`${job.originalName} 이력 삭제`}
              disabled={isRemoving}
              onClick={() => remove(job)}
            >
              이력 삭제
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
  const [isRemoving, setIsRemoving] = useState(false);
  const { mutate } = useSWRConfig();
  const jobs = useQuestionImportJobs(page, mine, filter);
  const { confirm, dialog } = useImportConfirm();
  const total = jobs.data?.totalCount ?? 0;
  const items = jobs.data?.items ?? [];
  const filtered = mine || Boolean(filter);

  useEffect(() => {
    if (!jobs.data) return;
    const lastPage = Math.max(1, Math.ceil(jobs.data.totalCount / pageSize));
    if (page > lastPage) setPage(lastPage);
  }, [jobs.data, page]);

  async function remove(job: ImportJob) {
    if (
      !(await confirm({
        title: "가져오기 이력을 삭제할까요?",
        detail: `‘${job.originalName}’ 이력이 모든 관리자의 가져오기 목록에서 사라져요. 이미 등록한 문항과 학생 응답은 유지돼요.`,
        action: "이력 삭제",
        destructive: true,
      }))
    )
      return;
    setIsRemoving(true);
    try {
      await importMutate(`${importPath}/${job.id}/history`, "delete");
    } catch (error) {
      toast.error((error as Error).message);
      setIsRemoving(false);
      return;
    }
    toast.success("가져오기 이력을 삭제했어요.");
    try {
      await mutate(
        (key) => typeof key === "string" && key.startsWith(`${importPath}?`),
      );
    } catch {
      toast.error("목록을 갱신하지 못했어요. 다시 불러와 주세요.");
    } finally {
      setIsRemoving(false);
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
                isRemoving={isRemoving}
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
