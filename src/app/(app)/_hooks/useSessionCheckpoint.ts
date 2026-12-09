"use client";

import useSWR from "swr";
import { BaseResponse, http } from "@/lib/http/http";
import { useAuthStore } from "@/lib/store/providers/auth.provider";
import type { SubmissionAnswerRequestAppDto } from "@/lib/http/apis/dtos/app/question/submission-answer-request.app.dto";

export type DraftAnswer = Partial<SubmissionAnswerRequestAppDto> | null;
export type CheckpointState = {
  phase: "ready" | "running" | "paused" | "finished" | "legacy";
  revision: number;
  currentQuestionMapId: string | null;
  timeLimitMinutes: number | null;
  elapsedMs: number;
  remainingMs: number | null;
};
type Checkpoint = CheckpointState & {
  items: {
    questionMapId: string;
    questionId: string;
    answeredAt: string | null;
    draftAnswer: DraftAnswer;
  }[];
};
export type Draft = {
  questionMapId: string;
  answer: DraftAnswer;
  baseAnsweredAt: string | null;
};

function unwrap<T>(res: BaseResponse<T>) {
  if (res.code !== 200)
    throw new Error(
      res.message || "응시 정보를 저장하거나 불러오지 못했습니다.",
    );
  return res.data;
}

export function useSessionCheckpoint(sessionId: number) {
  const userId = useAuthStore((state) => state.user?.sub);
  const url = `/questions/sessions/${sessionId}/checkpoint`;
  const { data, error, mutate } = useSWR<Checkpoint>(
    userId == null
      ? null
      : ["session-checkpoint", String(userId), String(sessionId)],
    async () => unwrap((await http.get<BaseResponse<Checkpoint>>(url)).data),
    { revalidateOnFocus: false },
  );
  async function change(
    action: "start" | "resume" | "finish" | "pause",
    payload: {
      timeLimitMinutes?: number;
      currentQuestionMapId?: string;
      drafts?: Draft[];
    } = {},
  ) {
    if (!data) throw new Error("응시 정보를 불러온 뒤 다시 시도해 주세요.");
    const body = { ...payload, revision: data.revision };
    const response =
      action === "pause"
        ? await http.put<BaseResponse<CheckpointState>>(url, body, { timeout: 15000 })
        : await http.post<BaseResponse<CheckpointState>>(
            `${url}/${action}`,
            body,
            { timeout: 15000 },
          );
    const state = unwrap(response.data);
    const edits = new Map(
      payload.drafts?.map((draft) => [draft.questionMapId, draft]),
    );
    const items = data.items.map((item) => {
      const edit = edits.get(item.questionMapId);
      return edit ? { ...item, draftAnswer: edit.answer } : item;
    });
    await mutate({ ...data, ...state, items }, { revalidate: false });
    return state;
  }
  return { data, error, refresh: mutate, change };
}
