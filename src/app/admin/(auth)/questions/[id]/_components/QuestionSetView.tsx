"use client";

import { useEffect, useRef } from "react";
import useSWR, { mutate as invalidate } from "swr";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { QuestionGroupData } from "@/components/ui/question/QuestionGroupCard";
import { useQuestion } from "@/app/admin/_hooks/apis/useQuestions";
import { adminHttpSWR, BaseResponse } from "@/lib/http/admin-http";
import { setDisplayName } from "@/utils/set-heading";
import useAppRouter from "@/hooks/useAppRouter";
import { QuestionGroupEditor } from "./QuestionGroupEditor";
import { QuestionCard, useEditGuard } from "./QuestionCard";

type SetDetail = QuestionGroupData & {
  version: number;
  questions: { id: number; title: string; groupOrder: number | null }[];
};

/**
 * 세트 한 화면: 위에 공통 지문·그림, 아래에 하위 문제를 순서대로 모두 보여 준다.
 * 세트의 어느 문제로 들어와도 같은 화면이고, 들어온 문제 위치로 스크롤한다.
 * 한 번에 하나만 고칠 수 있고, 저장하지 않은 내용이 있으면 다른 곳으로 가기 전에 묻는다.
 */
export function QuestionSetView({ groupId, focusId }: { groupId: number; focusId: number }) {
  const path = `/admin/question-groups/${groupId}`;
  const { data, isLoading, error, mutate } = useSWR<BaseResponse<SetDetail>>(path, adminHttpSWR, {
    revalidateOnFocus: false,
  });
  const set = data?.data;
  const { question: focus } = useQuestion(focusId);
  const { navigate } = useAppRouter();
  const guard = useEditGuard();
  const scrolled = useRef(false);

  useEffect(() => {
    if (!set || scrolled.current) return;
    scrolled.current = true;
    if (set.questions[0]?.id === focusId) return;
    document.getElementById(`question-${focusId}`)?.scrollIntoView({ block: "start" });
  }, [focusId, set]);

  if (isLoading && !set)
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="size-8" />
      </div>
    );
  if (error || !set)
    return (
      <p role="alert" className="text-sm text-destructive">
        세트를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.
      </p>
    );

  const meta = [focus?.unitName, focus?.sourceLabel].filter(Boolean).join(" · ");
  return (
    <div className="space-y-8 pb-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {setDisplayName(set.title, set.questions.length)}
          </h1>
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

      <QuestionGroupEditor
        group={set}
        beforeOpen={async () => {
          if (!(await guard.leaveEditing())) return false;
          guard.stopEditing();
          return true;
        }}
        onSaved={() =>
          Promise.all([
            mutate(),
            invalidate((key) => typeof key === "string" && key.startsWith("/admin/questions")),
          ])
        }
      />

      <section aria-label="세트 문제" className="space-y-4">
        {set.questions.map((member, index) => (
          <QuestionCard
            key={member.id}
            id={member.id}
            heading={`문제 ${index + 1}`}
            focused={member.id === focusId}
            editing={guard.editingId === member.id}
            onEdit={() => void guard.startEditing(member.id)}
            onCancel={() => void guard.cancelEditing()}
            onSaved={() => {
              guard.stopEditing();
              void mutate();
            }}
            onDirtyChange={guard.setDirty}
          />
        ))}
      </section>
      {guard.dialog}
    </div>
  );
}
