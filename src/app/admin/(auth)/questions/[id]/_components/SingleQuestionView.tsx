"use client";

import { Button } from "@/components/ui/button";
import { useQuestion } from "@/app/admin/_hooks/apis/useQuestions";
import useAppRouter from "@/hooks/useAppRouter";
import { QuestionCard, useEditGuard } from "./QuestionCard";

/**
 * 세트가 아닌 문제의 상세. 세트 화면의 하위 문제 카드와 같은 모습으로
 * 처음에는 학생에게 보이는 모습(사진 포함)을 보여 주고, [고치기]를 누를 때만 수정 폼을 연다.
 */
export function SingleQuestionView({ questionId }: { questionId: number }) {
  const { question } = useQuestion(questionId);
  const { navigate } = useAppRouter();
  const guard = useEditGuard();
  const source = question?.sourceLabel
    ? `${question.sourceLabel}${question.sourceNumber ? ` · ${question.sourceNumber}번` : ""}`
    : null;
  const meta = [question?.unitName, source].filter(Boolean).join(" · ");

  return (
    <div className="space-y-8 pb-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">문제 보기</h1>
          {meta && <p className="mt-1 text-muted-foreground">{meta}</p>}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            if (await guard.leaveEditing()) navigate("push", "/admin/questions");
          }}
        >
          목록으로
        </Button>
      </div>
      <QuestionCard
        id={questionId}
        // 고치는 중에는 수정 폼이므로 "학생에게 보이는 모습"이라는 제목을 붙이지 않는다.
        heading={guard.editingId === questionId ? "" : "학생에게 보이는 모습"}
        editing={guard.editingId === questionId}
        onEdit={() => void guard.startEditing(questionId)}
        onCancel={() => void guard.cancelEditing()}
        onSaved={guard.stopEditing}
        onDirtyChange={guard.setDirty}
      />
      {guard.dialog}
    </div>
  );
}
