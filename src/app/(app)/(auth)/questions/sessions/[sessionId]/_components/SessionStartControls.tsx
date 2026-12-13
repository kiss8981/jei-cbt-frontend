"use client";

import { useRef, useState } from "react";
import { useSessionCheckpoint } from "@/app/(app)/_hooks/useSessionCheckpoint";
import { useQuestionSessionStore } from "@/lib/store/providers/question-session.provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatHMS } from "@/utils/formatHMS";

export default function SessionStartControls({
  totalQuestions,
}: {
  totalQuestions: number;
}) {
  const { session, nextQuestion, currentQuestion, restoreQuestion } =
    useQuestionSessionStore((s) => s);
  const checkpoint = useSessionCheckpoint(session.id);
  const [minutes, setMinutes] = useState("30");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const pending = useRef(false);
  const saved = checkpoint.data;
  const ready = saved?.phase === "ready";
  const finished = saved?.phase === "finished";

  const start = async () => {
    if (!saved || pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      if (ready) {
        const value = Number(minutes);
        if (
          !/^[0-9]+$/.test(minutes) ||
          !Number.isSafeInteger(value * 60000) ||
          value < 1
        ) {
          throw new Error("제한시간을 1분 이상의 정수로 입력해 주세요.");
        }
        await checkpoint.change("start", { timeLimitMinutes: value });
      } else if (saved.phase === "paused") {
        await checkpoint.change("resume");
      }
      if (saved.currentQuestionMapId)
        await restoreQuestion(saved.currentQuestionMapId);
      else if (session.lastQuestionMapId) await currentQuestion();
      else await nextQuestion();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "시작하지 못했습니다. 다시 시도해 주세요.",
      );
      await checkpoint.refresh().catch(() => undefined);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-3">
      {ready && (
        <label className="grid gap-1 text-sm">
          제한시간 (분)
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            disabled={busy}
          />
        </label>
      )}
      {saved?.remainingMs != null && (
        <p className="text-sm">
          남은 시간 {formatHMS(Math.ceil(saved.remainingMs / 1000))}
        </p>
      )}
      {message && <p role="alert">{message}</p>}
      {checkpoint.error && (
        <Button variant="outline" onClick={() => void checkpoint.refresh()}>
          응시 정보 다시 불러오기
        </Button>
      )}
      <Button
        variant="outline"
        disabled={!saved || busy || finished || !totalQuestions}
        onClick={() => void start()}
      >
        {totalQuestions === 0
          ? "풀 수 있는 문항이 없습니다"
          : finished
            ? "종료한 풀이"
            : busy
              ? "불러오는 중"
              : saved?.currentQuestionMapId || saved?.phase === "running"
                ? "이어하기"
                : "학습시작"}
      </Button>
    </div>
  );
}
