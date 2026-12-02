"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useQuestion } from "@/app/admin/_hooks/apis/useQuestions";
import { typeText } from "@/lib/http/apis/dtos/common/question-type.enum";
import { cn } from "@/lib/utils";
import { useImportConfirm } from "@/app/admin/(auth)/question-imports/_components/useImportConfirm";
import Question from "./Question";
import { AdminQuestionPreview } from "./AdminQuestionPreview";

/**
 * 한 번에 하나만 고치게 하고, 저장하지 않은 내용이 있으면 다른 곳으로 가기 전에 묻는다.
 * 세트 화면과 낱개 문제 화면이 함께 쓴다.
 */
export function useEditGuard() {
  const { confirm, dialog } = useImportConfirm();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /** 고치던 내용이 있으면 버려도 되는지 묻는다. */
  const leaveEditing = useCallback(async () => {
    if (editingId == null || !dirty) return true;
    return confirm({
      title: "고친 내용을 저장하지 않았어요.",
      detail: "지금 나가면 고친 내용이 사라져요. 그래도 나갈까요?",
      action: "저장하지 않고 나가기",
      destructive: true,
    });
  }, [confirm, dirty, editingId]);

  const stopEditing = useCallback(() => {
    setDirty(false);
    setEditingId(null);
  }, []);

  const startEditing = useCallback(
    async (id: number) => {
      if (!(await leaveEditing())) return;
      setDirty(false);
      setEditingId(id);
    },
    [leaveEditing]
  );

  const cancelEditing = useCallback(async () => {
    if (await leaveEditing()) stopEditing();
  }, [leaveEditing, stopEditing]);

  return { editingId, setDirty, leaveEditing, stopEditing, startEditing, cancelEditing, dialog };
}

/**
 * 문제 한 개: 처음에는 학생에게 보이는 모습 + 정답 표시, [고치기]를 누르면 기존 수정 폼.
 * 저장하거나 취소하면 다시 미리보기로 돌아온다.
 */
export function QuestionCard({
  id,
  heading,
  focused = false,
  editing,
  onEdit,
  onCancel,
  onSaved,
  onDirtyChange,
}: {
  id: number;
  heading: string;
  focused?: boolean;
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSaved: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { question, isLoading, error } = useQuestion(id);
  return (
    <article
      id={`question-${id}`}
      aria-labelledby={`question-${id}-title`}
      className={cn(
        "scroll-mt-6 space-y-4 rounded-xl border p-4 sm:p-5",
        focused && "border-blue-400 dark:border-blue-600"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`question-${id}-title`} className="font-semibold">
          {heading}
          {question && (
            <span
              className={cn(
                "text-sm font-normal text-muted-foreground",
                heading && "ml-2"
              )}
            >
              {typeText(question.type)}
              {question.sourceNumber && ` · 원본 ${question.sourceNumber}번`}
            </span>
          )}
        </h3>
        {!editing && (
          <Button type="button" variant="outline" onClick={onEdit}>
            고치기
          </Button>
        )}
      </div>
      {editing ? (
        <Question questionId={id} embedded={{ onCancel, onSaved, onDirtyChange }} />
      ) : !question && !isLoading && error ? (
        <p role="alert" className="text-sm text-destructive">
          문제를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.
        </p>
      ) : isLoading || !question ? (
        <div className="flex h-24 items-center justify-center">
          <Spinner className="size-6" />
        </div>
      ) : (
        <AdminQuestionPreview question={question} />
      )}
    </article>
  );
}
