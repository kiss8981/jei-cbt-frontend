"use client";

import { useQuestionSessions } from "@/app/admin/_hooks/apis/useQuestionSessions";
import { Pagination } from "@/components/ui/pagination";
import { useMemo } from "react";
import { LearnRecordsFilter } from "./LearnRecordsFilter";
import { UseQuestionSessionsSearchParams } from "@/app/admin/_hooks/apis/useQuestionSessions";
import { LearnRecordsTable } from "./LearnRecordsTable";
import { useAdminQuestionSessionFilterStore } from "@/lib/store/stores/admin-question-sessions-store";
import {
  AdminListBody,
  AdminListSummary,
  AdminPageHeader,
  listCountText,
} from "@/app/admin/_components/AdminPage";

const LearnRecords = () => {
  const store = useAdminQuestionSessionFilterStore();

  const apiParams = useMemo(() => {
    const params: UseQuestionSessionsSearchParams = {
      page: store.page,
      limit: store.pageSize,
    };

    if (store.searchQuery.trim()) {
      params.keyword = store.searchQuery.trim();
    }

    return params;
  }, [store.searchQuery, store.page, store.pageSize]);

  const { questions, totalCount, isLoading, error } =
    useQuestionSessions(apiParams);
  const hasFilter = Boolean(store.searchQuery.trim());

  return (
    <>
      <AdminPageHeader
        title="학습 기록 조회"
        description="학생이 언제, 얼마나 공부했는지 봐요."
      />

      <LearnRecordsFilter />

      <AdminListBody>
        <AdminListSummary
          text={listCountText({
            isLoading,
            error,
            totalCount,
            label: "학습 기록",
            counter: "건",
          })}
          onReset={hasFilter ? store.clearAll : undefined}
        />
        <LearnRecordsTable items={questions} isLoading={isLoading} />
      </AdminListBody>

      <Pagination
        totalCount={totalCount}
        isLoading={isLoading}
        useStore={useAdminQuestionSessionFilterStore}
      />
    </>
  );
};

export default LearnRecords;
