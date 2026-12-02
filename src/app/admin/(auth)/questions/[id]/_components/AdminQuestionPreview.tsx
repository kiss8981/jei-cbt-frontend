"use client";

import { CheckCircle2 } from "lucide-react";
import { QuestionPrompt } from "@/components/ui/question/QuestionPrompt";
import { questionImageUrl } from "@/components/ui/question/QuestionGroupCard";
import type { GetQuestionAdminUnionDto } from "@/lib/http/apis/dtos/admin/question/get-question.admin.dto";
import { QuestionType } from "@/lib/http/apis/dtos/common/question-type.enum";
import { cn } from "@/lib/utils";

const CHOICE_MARKERS = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩"];

function Answer({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-emerald-300 p-3 text-sm dark:border-emerald-700">
      <p className="mb-1 font-semibold text-emerald-800 dark:text-emerald-300">{label}</p>
      {children}
    </div>
  );
}

/**
 * 세트 화면에서 문제를 고치기 전에 보이는 모습. 학생에게 보이는 문제와 보기에 정답 표시를 더한다.
 * 공통 지문은 세트 화면 위에 한 번만 보이므로 여기서는 그리지 않는다.
 */
export function AdminQuestionPreview({ question }: { question: GetQuestionAdminUnionDto }) {
  // 빈칸 채우기는 제목의 {0}, {1}을 학생 화면처럼 빈칸으로 보여 준다.
  const title =
    question.type === QuestionType.MULTIPLE_SHORT_ANSWER
      ? (question.title ?? "").replace(/\{(\d+)\}/g, (_, index) => `( 빈칸 ${Number(index) + 1} )`)
      : (question.title ?? "");
  return (
    <div className="space-y-3">
      <QuestionPrompt
        question={title}
        additionalText={question.additionalText}
        photos={question.photos ?? []}
      />
      {(question.type === QuestionType.MULTIPLE_CHOICE ||
        question.type === QuestionType.MULTIPLE_CHOICE_INPUT) && (
        <ol className="space-y-2">
          {(question.choices ?? []).map((choice, index) => (
            <li
              key={choice.id}
              className={cn(
                "flex items-start gap-2 rounded-lg border p-3 text-sm",
                choice.isCorrect && "border-emerald-400 dark:border-emerald-600"
              )}
            >
              <span className="shrink-0 tabular-nums">{CHOICE_MARKERS[index] ?? `${index + 1}.`}</span>
              <div className="min-w-0 flex-1 space-y-2">
                {choice.content && <p className="whitespace-pre-wrap">{choice.content}</p>}
                {choice.image && (
                  <img
                    src={questionImageUrl(choice.image)}
                    alt={`${index + 1}번 보기 그림`}
                    className="max-h-40 object-contain"
                  />
                )}
              </div>
              {choice.isCorrect && (
                <span className="flex shrink-0 items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 aria-hidden="true" className="size-4" />
                  정답
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
      {question.type === QuestionType.TRUE_FALSE && (
        <Answer label="정답">
          {question.correctAnswer == null
            ? "정답이 없어요."
            : question.correctAnswer
              ? "O (맞아요)"
              : "X (틀려요)"}
        </Answer>
      )}
      {question.type === QuestionType.SHORT_ANSWER && (
        <Answer label="정답 (이 중 하나와 같으면 맞아요)">
          {(question.correctAnswers ?? []).map((answer) => answer.content).join(" / ") ||
            "정답이 없어요."}
        </Answer>
      )}
      {question.type === QuestionType.MULTIPLE_SHORT_ANSWER && (
        <Answer label="빈칸 정답">
          <ul className="space-y-1">
            {[...(question.correctAnswers ?? [])]
              .sort((a, b) => a.orderIndex - b.orderIndex)
              .map((answer) => (
                <li key={answer.id}>
                  빈칸 {answer.orderIndex + 1}: {answer.content}
                </li>
              ))}
          </ul>
        </Answer>
      )}
      {question.type === QuestionType.MATCHING && (
        <Answer label="짝">
          <ul className="space-y-1">
            {(question.items ?? []).map((item, index) => (
              <li key={item.leftItem?.id ?? index}>
                {item.leftItem?.content} → {item.rightItem?.content}
              </li>
            ))}
          </ul>
        </Answer>
      )}
      {question.type === QuestionType.INTERVIEW && (
        <Answer label="모범 답안">
          <p className="whitespace-pre-wrap">{question.answer || "모범 답안이 없어요."}</p>
        </Answer>
      )}
      {question.explanation && (
        <div className="rounded-lg border p-3 text-sm">
          <p className="mb-1 font-semibold">해설</p>
          <p className="whitespace-pre-wrap text-muted-foreground">{question.explanation}</p>
        </div>
      )}
    </div>
  );
}
