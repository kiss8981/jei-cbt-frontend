"use client";

import { Spinner } from "@/components/ui/spinner";
import { useQuestion } from "@/app/admin/_hooks/apis/useQuestions";
import { QuestionSetView } from "./QuestionSetView";
import { SingleQuestionView } from "./SingleQuestionView";

/**
 * 세트에 속한 문제면 세트 한 화면을, 아니면 낱개 문제 화면을 보여 준다.
 * 둘 다 처음에는 학생에게 보이는 모습이고 [고치기]를 눌러야 수정 폼이 나온다.
 * 새 문제 등록(/admin/questions/create)은 이 컴포넌트를 거치지 않아 처음부터 수정 폼이다.
 */
export function QuestionDetail({ questionId }: { questionId: number }) {
  const { question, isLoading } = useQuestion(questionId);
  if (isLoading && !question)
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="size-8" />
      </div>
    );
  if (question?.group)
    return <QuestionSetView groupId={Number(question.group.id)} focusId={Number(questionId)} />;
  return <SingleQuestionView questionId={Number(questionId)} />;
}
