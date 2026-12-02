"use client";

import { useEffect } from "react";
import useAppRouter from "@/hooks/useAppRouter";
import { useSelectedExamStore } from "@/lib/store/stores/selected-exam-store";
import { EXAM_ENABLED } from "@/utils/features";

export const useSelectedExamGuard = () => {
  const { navigate } = useAppRouter();
  const examId = useSelectedExamStore(state => state.examId);
  const hydrated = useSelectedExamStore(state => state.hydrated);

  useEffect(() => {
    if (EXAM_ENABLED && hydrated && !examId) {
      navigate("replace", "/");
    }
  }, [examId, hydrated, navigate]);

  // 시험 기능을 끈 환경에서는 시험을 고르지 않아도 되고, 능력단위를 시험으로 거르지도 않는다.
  // (예전에 골라 둔 시험이 브라우저에 남아 있어도 쓰지 않는다.)
  if (!EXAM_ENABLED) {
    return { examId: null, hydrated: true, hasSelectedExam: true };
  }

  return {
    examId,
    hydrated,
    hasSelectedExam: !!examId,
  };
};
