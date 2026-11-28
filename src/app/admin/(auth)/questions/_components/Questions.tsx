"use client";

import {
  useQuestionRows,
  UseQuestionsSearchParams,
} from "@/app/admin/_hooks/apis/useQuestions";
import { Pagination } from "@/components/ui/pagination";
import { useQuestionsFilterStore } from "@/lib/store/stores/questions-store";
import { useEffect, useMemo, useState } from "react";
import { QuestionsFilter } from "./QuestionsFilter";
import { Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuestionsTable } from "./QuestionsTable";
import { QuestionExcel, type QuestionExcelMode } from "./QuestionExcel";
import { QuestionBulkDelete } from "./QuestionBulkDelete";
import { QuestionRegisterDialog } from "./QuestionRegisterDialog";
import type { QuestionListRowQuestion } from "@/lib/http/apis/dtos/admin/question/get-question-list.admin.dto";
import { toast } from "sonner";
import Link from "next/link";
import {
  AdminListBody,
  AdminListSummary,
  AdminPageHeader,
} from "@/app/admin/_components/AdminPage";

const Questions = ({ sourceImportJobId }: { sourceImportJobId?: number }) => {
  const store = useQuestionsFilterStore();
  const [selected, setSelected] = useState<Record<string, QuestionListRowQuestion>>({});
  const [registerOpen, setRegisterOpen] = useState(false);
  const [excelMode, setExcelMode] = useState<QuestionExcelMode>(null);
  const selectionScope = JSON.stringify([store.searchQuery, store.unitFilter, store.questionTypeFilter]);
  useEffect(() => setSelected({}), [selectionScope]);

  const apiParams = useMemo(() => {
    const params: UseQuestionsSearchParams = {
      page: store.page,
      limit: store.pageSize,
      sourceImportJobId,
    };

    if (store.searchQuery.trim()) {
      params.keyword = store.searchQuery.trim();
    }

    if (!store.unitFilter.includes("ALL") && store.unitFilter.length > 0) {
      const unitIds = store.unitFilter.join(",");
      params.unitIds = unitIds;
    }

    if (store.questionTypeFilter && store.questionTypeFilter.length > 0) {
      params.questionTypes = store.questionTypeFilter.join(",");
    }

    return params;
  }, [
    store.searchQuery,
    store.unitFilter,
    store.page,
    store.pageSize,
    store.questionTypeFilter,
    sourceImportJobId,
  ]);

  const { rows, totalCount, totalQuestions, totalGroups, isLoading, error } = useQuestionRows(apiParams);
  const selectedIds = useMemo(() => new Set(Object.keys(selected)), [selected]);
  const tooMany = () => toast.error("한 번에 500개까지 고를 수 있어요.");
  const toggle = (item: QuestionListRowQuestion) => {
    const id = String(item.id);
    if (!selected[id] && Object.keys(selected).length >= 500) { tooMany(); return; }
    setSelected(current => { const next = { ...current }; if (next[id]) delete next[id]; else next[id] = item; return next; });
  };
  /** 세트 줄·페이지 전체 선택: 구성원 모두를 한꺼번에 고르거나 풀어요. */
  const toggleMany = (items: QuestionListRowQuestion[], select: boolean) => {
    const next = { ...selected };
    items.forEach(item => { if (select) next[String(item.id)] = item; else delete next[String(item.id)]; });
    if (Object.keys(next).length > 500) { tooMany(); return; }
    setSelected(next);
  };
  const countText = isLoading
    ? "불러오는 중이에요…"
    : error
      ? "목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요."
      : `문제 ${totalQuestions.toLocaleString("ko-KR")}개${totalGroups ? ` (세트 ${totalGroups.toLocaleString("ko-KR")}개 포함)` : ""}`;
  const hasFilter =
    Boolean(store.searchQuery.trim()) ||
    (!store.unitFilter.includes("ALL") && store.unitFilter.length > 0) ||
    (store.questionTypeFilter?.length ?? 0) > 0;

  return (
    <>
      <AdminPageHeader
        title="문제 목록"
        description="등록된 문제를 찾아보고, 새 문제를 등록해요. 문제 이름을 누르면 내용을 보고 고칠 수 있어요."
      >
        <Button type="button" variant="outline" onClick={() => setExcelMode("download")}>
          <Download aria-hidden="true" />
          엑셀로 내려받기
        </Button>
        <Button type="button" onClick={() => setRegisterOpen(true)}>
          <Plus aria-hidden="true" />
          문제 등록
        </Button>
      </AdminPageHeader>

      <QuestionRegisterDialog
        open={registerOpen}
        onOpenChange={setRegisterOpen}
        onExcel={() => {
          setRegisterOpen(false);
          setExcelMode("upload");
        }}
      />
      <QuestionExcel mode={excelMode} onModeChange={setExcelMode} />

      {sourceImportJobId && (
        <p className="flex flex-wrap gap-2 rounded-xl border px-4 py-3 text-sm">
          이 파일에서 AI로 가져온 문제만 보고 있어요.
          <Link href="/admin/questions" className="font-medium underline underline-offset-4">
            모든 문제 보기
          </Link>
        </p>
      )}

      <QuestionsFilter />

      <AdminListBody>
        <AdminListSummary
          text={countText}
          onReset={hasFilter ? store.clearAll : undefined}
        />
        <QuestionBulkDelete selected={Object.values(selected)} onClear={() => setSelected({})} onDeleted={() => { setSelected({}); store.setPage(1); }} />
        <QuestionsTable
          rows={rows}
          isLoading={isLoading}
          selectedIds={selectedIds}
          onToggle={toggle}
          onToggleMany={toggleMany}
        />
      </AdminListBody>

      <Pagination
        totalCount={totalCount}
        isLoading={isLoading}
        useStore={useQuestionsFilterStore}
      />
    </>
  );
};

export default Questions;
