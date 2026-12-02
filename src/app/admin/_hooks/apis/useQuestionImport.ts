"use client";

import useSWR from "swr";
import { PaginationResponse } from "@/lib/http/admin-http";
import { importGet, importPath } from "@/lib/http/apis/admin/question-import";
import {
  AiStatus,
  ImportJob,
  JobStatus,
} from "@/lib/http/apis/dtos/admin/question-import/question-import";

export const runningImportStates: JobStatus[] = [
  "QUEUED",
  "EXTRACTING",
  "ANALYZING",
  "MATCHING",
  "WAITING_AI",
];

export function useQuestionImportStatus() {
  return useSWR<AiStatus>(`${importPath}/ai/status`, importGet, {
    dedupingInterval: 30_000,
  });
}

export function useQuestionImportJobs(
  page: number,
  mine: boolean,
  status?: JobStatus
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: "20",
    mine: String(mine),
  });
  if (status) params.set("status", status);
  return useSWR<PaginationResponse<ImportJob>>(
    `${importPath}?${params}`,
    importGet,
    {
      refreshInterval: (data) =>
        data?.items.some((job) => runningImportStates.includes(job.status)) ? 2000 : 0,
    }
  );
}

export function useQuestionImport(id: number) {
  return useSWR<ImportJob>(
    Number.isSafeInteger(id) && id > 0 ? `${importPath}/${id}` : null,
    importGet,
    {
      refreshInterval: (job) =>
        job && runningImportStates.includes(job.status) ? 2000 : 0,
    }
  );
}
