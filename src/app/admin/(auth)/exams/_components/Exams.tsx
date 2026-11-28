"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { useExams } from "@/app/admin/_hooks/apis/useExams";
import { useExamsFilterStore } from "@/lib/store/stores/exams-store";
import {
  AdminListBody,
  AdminListSummary,
  AdminPageHeader,
  listCountText,
} from "@/app/admin/_components/AdminPage";
import { ExamsFilter } from "./ExamsFilter";
import { ExamsTable } from "./ExamsTable";
import { ExamCreateModal } from "./ExamCreateModal";

const Exams = () => {
  const store = useExamsFilterStore();
  const [openCreateModal, setOpenCreateModal] = useState(false);

  const apiParams = useMemo(() => {
    const params: {
      page: number;
      limit: number;
      keyword?: string;
      type?: string;
    } = {
      page: store.page,
      limit: store.pageSize,
    };

    if (store.searchQuery.trim()) {
      params.keyword = store.searchQuery.trim();
    }

    if (store.typeFilter !== "ALL") {
      params.type = store.typeFilter;
    }

    return params;
  }, [store.page, store.pageSize, store.searchQuery, store.typeFilter]);

  const { exams, totalCount, isLoading, error } = useExams(apiParams);
  const hasFilter =
    Boolean(store.searchQuery.trim()) || store.typeFilter !== "ALL";

  return (
    <>
      <ExamCreateModal
        open={openCreateModal}
        onOpenChange={setOpenCreateModal}
      />

      <AdminPageHeader
        title="시험 관리"
        description="학생이 고르는 시험이에요. 능력단위를 시험에 묶어 두면 그 시험의 문제로 나와요."
      >
        <Button type="button" onClick={() => setOpenCreateModal(true)}>
          <Plus aria-hidden="true" />
          시험 등록
        </Button>
      </AdminPageHeader>

      <ExamsFilter />

      <AdminListBody>
        <AdminListSummary
          text={listCountText({ isLoading, error, totalCount, label: "시험" })}
          onReset={hasFilter ? store.clearAll : undefined}
        />
        <ExamsTable items={exams} isLoading={isLoading} />
      </AdminListBody>

      <Pagination
        totalCount={totalCount}
        isLoading={isLoading}
        useStore={useExamsFilterStore}
      />
    </>
  );
};

export default Exams;
