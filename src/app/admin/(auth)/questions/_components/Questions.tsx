"use client";

import {
  useQuestionRows,
  UseQuestionsSearchParams,
} from "@/app/admin/_hooks/apis/useQuestions";
import { Pagination } from "@/components/ui/pagination";
import { useQuestionsFilterStore } from "@/lib/store/stores/questions-store";
import { useEffect, useMemo, useState } from "react";
import { QuestionsFilter } from "./QuestionsFilter";
import { Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { QuestionsTable } from "./QuestionsTable";
import { QuestionExcel } from "./QuestionExcel";
import { QuestionBulkDelete } from "./QuestionBulkDelete";
import type { QuestionListRowQuestion } from "@/lib/http/apis/dtos/admin/question/get-question-list.admin.dto";
import { toast } from "sonner";
import Link from "next/link";

const Questions = ({ sourceImportJobId }: { sourceImportJobId?: number }) => {
  const store = useQuestionsFilterStore();
  const [selected, setSelected] = useState<Record<string, QuestionListRowQuestion>>({});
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
      ? "목록을 불러오지 못했어요."
      : totalQuestions === 0
        ? "일치하는 문제가 없어요."
        : `문제 ${totalQuestions.toLocaleString("ko-KR")}개${totalGroups ? ` (세트 ${totalGroups.toLocaleString("ko-KR")}개 포함)` : ""}`;

  return (
    <>
      <div className="flex w-full flex-col gap-4">
        <div className="flex items-center justify-between">
          <Label className="text-lg">문제 관리</Label>
          <div className="flex flex-wrap ml-auto gap-2">
            <Button asChild>
              <Link href="/admin/questions/create">
                <Plus className="h-4 w-4" />
                개별 등록
              </Link>
            </Button>
            <QuestionExcel />
            <Button asChild variant="outline">
              <Link href="/admin/question-imports/new">AI 문서 등록</Link>
            </Button>
            <Button
              type="button"
              size="default"
              onClick={store.clearAll}
              variant="ghost"
              className="rounded-xl bg-neutral-200 text-black hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
              초기화
            </Button>
          </div>
        </div>

        {sourceImportJobId && <div className="flex flex-wrap gap-2 text-sm">이 파일에서 AI로 가져온 문제만 보고 있어요.
          <Link href="/admin/questions" className="underline underline-offset-4">모든 문제 보기</Link>
        </div>}
        <QuestionsFilter />
      </div>

      <Label role="status" className="mr-auto">{countText}</Label>

      <QuestionBulkDelete selected={Object.values(selected)} onClear={() => setSelected({})} onDeleted={() => { setSelected({}); store.setPage(1); }} />
      <QuestionsTable
        rows={rows}
        isLoading={isLoading}
        selectedIds={selectedIds}
        onToggle={toggle}
        onToggleMany={toggleMany}
      />

      <Pagination
        totalCount={totalCount}
        isLoading={isLoading}
        useStore={useQuestionsFilterStore}
      />
    </>
  );
};

export default Questions;
