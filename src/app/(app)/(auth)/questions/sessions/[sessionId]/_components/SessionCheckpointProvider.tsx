"use client";

import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { useAuthStore } from "@/lib/store/providers/auth.provider";
import { pausedSessionsKey } from "@/app/(app)/_components/PausedSessions";
import { Button } from "@/components/ui/button";
import ResultDialog from "@/components/ui/question/ResultDialog";
import useAppRouter from "@/hooks/useAppRouter";
import { useQuestionSessionStore } from "@/lib/store/providers/question-session.provider";
import {
  useSessionCheckpoint,
  Draft,
  DraftAnswer,
} from "@/app/(app)/_hooks/useSessionCheckpoint";
import { useSessionSegment } from "@/app/(app)/_hooks/useQuestionSessionSegment";
import { useCheckpointClock } from "@/app/(app)/_hooks/useCheckpointClock";
import { SessionDraftContext } from "@/app/(app)/_hooks/session-draft-context";

export default function SessionCheckpointProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { session, question, isQuestionLoading, isMockAnswerSubmitting } =
    useQuestionSessionStore((s) => s);
  const { data, change, refresh } = useSessionCheckpoint(session.id);
  const { navigate } = useAppRouter();
  const userId = useAuthStore((s) => s.user?.sub);
  const { mutate } = useSWRConfig();
  const [dirty, setDirty] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState(false);
  const [gradeOpen, setGradeOpen] = useState(false);
  const pending = useRef(false);
  const [saveError, setSaveError] = useState("");
  const answerFormId = useId();
  const [submitBarContainer, setSubmitBarContainer] =
    useState<HTMLDivElement | null>(null);
  const { start: startLegacy, elapsedMs: legacyElapsedMs } = useSessionSegment(
    session.id,
    { enabled: data?.phase === "legacy" },
  );
  const legacyStarted = useRef(false);
  useEffect(() => {
    if (data?.phase === "legacy" && question && !legacyStarted.current) {
      legacyStarted.current = true;
      void startLegacy();
    }
  }, [data?.phase, question, startLegacy]);
  const clock = useCheckpointClock(
    session.id,
    data,
    !!question && data?.phase === "running" && !busy,
  );
  const expired = !!question && data?.phase === "running" && clock.expired;
  const answerControlsLocked =
    busy || expired || (isQuestionLoading && !!question);
  const pauseDisabled =
    !data || !question || busy || isQuestionLoading || isMockAnswerSubmitting;
  const rows = data?.items ?? [];

  function edit(answer: DraftAnswer) {
    if (pending.current || !question) return;
    const key = String(question.questionMapId);
    setDirty((previous) => ({
      ...previous,
      [key]: {
        questionMapId: key,
        answer,
        baseAnsweredAt:
          previous[key]?.baseAnsweredAt ??
          rows.find((row) => row.questionMapId === key)?.answeredAt ??
          null,
      },
    }));
  }
  function draftFor(mapId: number | string) {
    const key = String(mapId);
    if (dirty[key]) return dirty[key].answer;
    return (
      rows.find((row) => row.questionMapId === key)?.draftAnswer ?? undefined
    );
  }
  async function submitted(mapId: number | string) {
    setDirty((previous) => {
      const next = { ...previous };
      delete next[String(mapId)];
      return next;
    });
    await refresh().catch(() => undefined);
  }
  async function finish() {
    if (pending.current || !data) return false;
    pending.current = true;
    setBusy(true);
    try {
      if (data.phase !== "finished") await change("finish");
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "응시 종료를 저장하지 못했습니다.",
      );
      await refresh().catch(() => undefined);
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function pause() {
    if (pauseDisabled || pending.current || !question) return;
    pending.current = true;
    setBusy(true);
    setSaveError("");
    try {
      const payload = {
        currentQuestionMapId: String(question.questionMapId),
        drafts: Object.values(dirty),
      };
      await change("pause", payload);
      if (userId != null) void mutate(pausedSessionsKey(userId));
      navigate("reset", "/", "(tabs)");
    } catch (error) {
      const reason =
        error instanceof Error && error.message !== "Network Error"
          ? error.message + " "
          : "";
      setSaveError(
        reason +
          "저장하지 못했습니다. 입력한 답안을 그대로 두고 다시 시도해 주세요.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <SessionDraftContext.Provider
      value={{
        revision: data?.revision ?? 0,
        elapsedMs: data?.phase === "legacy" ? legacyElapsedMs : clock.elapsedMs,
        remainingMs: clock.remainingMs,
        draftFor,
        edit,
        submitted,
        finish,
        busy,
        pause,
        pauseDisabled,
        saveError,
        answerControlsLocked,
        answerFormId,
        submitBarContainer,
      }}
    >
      {expired && (
        <div
          className="mx-auto grid max-w-[600px] gap-2 px-4 py-2"
          role="status"
        >
          <p>
            제한시간이 끝났습니다. 제출한 답안으로 채점을 진행할 수 있습니다.
          </p>
          <Button onClick={() => setGradeOpen(true)}>채점하기</Button>
        </div>
      )}
      {gradeOpen && (
        <ResultDialog
          result={null}
          isResultOpen
          setIsResultOpen={setGradeOpen}
        />
      )}
      <div inert={answerControlsLocked}>{children}</div>
      {/* 저장은 제한시간이 끝나 답변 컨트롤이 잠긴 상태에서도 가능하다. */}
      <div ref={setSubmitBarContainer} />
    </SessionDraftContext.Provider>
  );
}
