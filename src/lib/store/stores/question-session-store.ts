import { createStore } from "zustand";
import { BaseResponse, http } from "@/lib/http/http";
import { GetQuestionSessionAppDtoUnion } from "@/lib/http/apis/dtos/app/question/get-question-session.app.dto";
import { GetQuestionWithStepAppDto } from "@/lib/http/apis/dtos/app/question/get-question-with-step.app.dto";
import { toast } from "sonner";

export interface QuestionSessionState {
  session: GetQuestionSessionAppDtoUnion;
  question: GetQuestionWithStepAppDto | null;
  isQuestionLoading: boolean;
  isFirstQuestion: boolean;
  hasMoreQuestions: boolean;
}

interface QuestionSessionActions {
  restoreQuestion: (questionMapId: string) => Promise<void>;
  nextQuestion: (initialLastQuestionMapId?: number) => Promise<void>;
  currentQuestion: () => Promise<void>;
  previousQuestion: () => Promise<void>;
  jumpToMockQuestion: (
    questionMapId: string,
    previousMapId?: string,
  ) => Promise<boolean>;
  beginMockAnswerSubmission: () => boolean;
  endMockAnswerSubmission: () => void;
}

export const initialQuestionSessionState: QuestionSessionState = {
  session: {} as GetQuestionSessionAppDtoUnion,
  question: null,
  isQuestionLoading: false,
  isFirstQuestion: false,
  hasMoreQuestions: true,
};

export type QuestionSessionStore = QuestionSessionState &
  QuestionSessionActions & { isMockAnswerSubmitting: boolean };

const buildQuery = (questionMapId?: number | string) => {
  const sp = new URLSearchParams();
  if (questionMapId) sp.append("currentQuestionMapId", String(questionMapId));
  const q = sp.toString();
  return q ? `?${q}` : "";
};

export const createQuestionSessionStore = (
  initState: QuestionSessionState = initialQuestionSessionState,
) =>
  createStore<QuestionSessionStore>((set, get) => {
    const loadQuestion = async (
      path: string,
      failureMessage: string,
      expectedMapId?: string,
    ) => {
      if (get().isQuestionLoading) return false;
      set({ isQuestionLoading: true });
      try {
        const { data } = await http.get<BaseResponse<GetQuestionWithStepAppDto>>(
          `/questions/sessions/${get().session.id}/${path}`,
        );
        if (data.code !== 200) {
          throw new Error(data.message || failureMessage);
        }
        if (expectedMapId && String(data.data.questionMapId) !== expectedMapId) {
          throw new Error("문항 목록이 변경되었습니다. 다시 선택해 주세요.");
        }

        set({
          question: data.data,
          isFirstQuestion: data.data.previousQuestionCount === 0,
          hasMoreQuestions: !data.data.isLastQuestion,
        });
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : failureMessage);
        return false;
      } finally {
        set({ isQuestionLoading: false });
      }
    };

    return {
      ...initState,
    restoreQuestion: async questionMapId => {
      if (get().isQuestionLoading) return;
      set({ isQuestionLoading: true });
      try {
        const { data } = await http.get<BaseResponse<GetQuestionWithStepAppDto>>(
          `/questions/sessions/${get().session.id}/checkpoint/questions/${questionMapId}`,
        );
        if (data.code !== 200) throw new Error(data.message || "저장한 문항을 불러오지 못했습니다.");
        set({ question: data.data, isFirstQuestion: data.data.previousQuestionCount === 0,
          hasMoreQuestions: !data.data.isLastQuestion });
      } finally { set({ isQuestionLoading: false }); }
    },
      isMockAnswerSubmitting: false,
      beginMockAnswerSubmission: () => {
        if (get().isMockAnswerSubmitting || get().isQuestionLoading) return false;
        set({ isMockAnswerSubmitting: true });
        return true;
      },
      endMockAnswerSubmission: () => set({ isMockAnswerSubmitting: false }),
      jumpToMockQuestion: async (questionMapId, previousMapId) => {
        const { session, question, isMockAnswerSubmitting } = get();
        if (session.type !== "MOCK" || isMockAnswerSubmitting) return false;
        if (String(question?.questionMapId) === questionMapId) return true;

        // 기존 다음 문항 조회에서 목표 문항 바로 앞의 매핑을 기준으로 사용한다.
        return loadQuestion(
          `next${buildQuery(previousMapId)}`,
          "문항을 불러오지 못했습니다.",
          questionMapId,
        );
      },
      nextQuestion: async initialLastQuestionMapId => {
        const suffix = buildQuery(
          initialLastQuestionMapId ?? get().question?.questionMapId,
        );
        await loadQuestion(`next${suffix}`, "다음 문제 불러오기에 실패했습니다.");
      },
      currentQuestion: async () => {
        await loadQuestion("current", "현재 문제 불러오기에 실패했습니다.");
      },
      previousQuestion: async () => {
        if (get().isMockAnswerSubmitting) return;
        const suffix = buildQuery(get().question?.questionMapId);
        await loadQuestion(`previous${suffix}`, "이전 문제 불러오기에 실패했습니다.");
      },
    };
  });
