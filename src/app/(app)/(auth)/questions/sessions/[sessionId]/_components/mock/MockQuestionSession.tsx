"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Spinner } from "@/components/ui/spinner";
import QuestionSessionAnswer from "../QuestionSessionAnswer";
import { useQuestionSessionStore } from "@/lib/store/providers/question-session.provider";
import MockQuestionSessionIndex from "./MockQuestionSessionIndex";
import { useSessionDrafts } from "@/app/(app)/_hooks/session-draft-context";
import { useCallback } from "react";
import { FixedElapsedTimeAndQuestionIndex } from "@/components/ui/question/FixedElapsedTimeAndQuestionIndex";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store/providers/auth.provider";
import {
  getMockAnswerSheet,
  mockAnswerSheetKey,
} from "@/lib/http/apis/app/question-session";
import useSWR from "swr";
import MockAnswerSheet from "./MockAnswerSheet";

const MockQuestionSession = () => {
  const {
    isQuestionLoading,
    isMockAnswerSubmitting,
    question,
    session,
    jumpToMockQuestion,
  } = useQuestionSessionStore(state => state);
  const clock = useSessionDrafts()!;
  const userId = useAuthStore(state => state.user?.sub);
  const { data: answerSheet, error, mutate } = useSWR(
    userId == null ? null : mockAnswerSheetKey(userId, session.id),
    () => getMockAnswerSheet(session.id),
  );
  const current = (question?.previousQuestionCount ?? 0) + 1;

  const selectQuestion = useCallback(
    async (number: number) => {
      const target = answerSheet?.items[number - 1];
      if (!target) return false;

      const moved = await jumpToMockQuestion(
        target.questionMapId,
        answerSheet.items[number - 2]?.questionMapId,
      );
      if (!moved) void mutate();
      if (moved && number !== current) window.scrollTo(0, 0);
      return moved;
    },
    [answerSheet, current, jumpToMockQuestion, mutate],
  );

const getContent = () => {
    if (isQuestionLoading && !question) {
      return {
        key: "loading",
        component: (
          <div className="h-full flex items-center justify-center w-full">
            <Spinner className="m-auto size-8" />
          </div>
        ),
      };
    } else if (!question) {
      return {
        key: "index",
        component: (
          <MockQuestionSessionIndex
            totalQuestions={answerSheet?.items.length ?? session.totalQuestions}
          />
        ),
      };
    } else {
      return {
        key: "session-answer",
        component: <QuestionSessionAnswer />,
      };
    }
  };

  const { key, component } = getContent();

  return (
    <div className="[--mock-answer-sheet-offset:var(--mock-answer-sheet-height,0px)] lg:[--mock-answer-sheet-offset:0px]">
      {question && error && !answerSheet && (
        <Button
          variant="outline"
          className="mx-5 mb-3"
          onClick={() => void mutate()}
        >
          답안표 다시 불러오기
        </Button>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="w-full h-full"
        >
          {component}
        </motion.div>
      </AnimatePresence>

      {question && (
        <>
          {answerSheet && (
            <MockAnswerSheet
              items={answerSheet.items}
              current={current}
              isNavigating={isQuestionLoading || isMockAnswerSubmitting}
              onSelect={selectQuestion}
            />
          )}
          <FixedElapsedTimeAndQuestionIndex
            ms={clock.remainingMs ?? clock.elapsedMs}
          countdown={clock.remainingMs != null}
            currentIndex={current}
            total={question.totalQuestionCount}
            bottomOffset="var(--mock-answer-sheet-offset)"
          />
        </>
      )}
    </div>
  );
};

export default MockQuestionSession;
