import { useQuestionSessionStore } from "@/lib/store/providers/question-session.provider";
import { type SessionDrafts, useSessionDrafts } from "@/app/(app)/_hooks/session-draft-context";
import { cn } from "@/lib/utils";
import { Save } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../button";
import { Spinner } from "../spinner";
import ResultDialog from "./ResultDialog";
import { SUBMIT_BAR_HEIGHT_VAR, useMeasuredHeight } from "./useMeasuredHeight";

interface SubmitButtonProps {
  isFirst?: boolean;
  onPrevious?: () => void;
  disabledSubmit?: boolean;
  loadingSubmit?: boolean;
  loadingPrevious?: boolean;
  isSession: boolean;
}

type SubmitBarProps = Omit<SubmitButtonProps, "isSession"> & {
  submitLabel: string;
  showPrevious?: boolean;
  isMock?: boolean;
  session?: SessionDrafts | null;
};

const SAVE_AND_EXIT_LABEL = "저장하고 나가기";

const SubmitBar = ({
  onPrevious,
  disabledSubmit,
  loadingSubmit,
  loadingPrevious,
  submitLabel,
  showPrevious,
  isMock,
  session,
}: SubmitBarProps) => {
  const [isOpenMockEndDialog, setIsOpenMockEndDialog] = useState(false);
  const [barRef, barHeight] = useMeasuredHeight<HTMLDivElement>(
    SUBMIT_BAR_HEIGHT_VAR,
  );
  const navigationClass = cn("min-w-0 flex-1 px-2", session && "h-11");

  const bar = (
    <div ref={barRef} className="fixed inset-x-0 bottom-0 z-50 bg-background">
      <div className={cn(
        "mx-auto w-[calc(100%-2rem)] max-w-[600px] pb-[calc(var(--safe-area-inset-bottom,0px)+12px)]",
        session ? "pt-2" : "pt-3",
      )}>
        {session?.saveError && (
          <p role="alert" className="mb-2 text-sm">
            {session.saveError}
          </p>
        )}
        <div className="flex gap-3">
          {session && (
            <Button
              type="button"
              size="icon-lg"
              variant="outline"
              className="size-11"
              aria-label={SAVE_AND_EXIT_LABEL}
              aria-busy={session.busy}
              title={SAVE_AND_EXIT_LABEL}
              disabled={session.pauseDisabled}
              onClick={() => void session.pause()}
            >
              {session.busy ? (
                <Spinner aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" className="size-5" />
              )}
            </Button>
          )}
          {showPrevious && (
            <Button
              type="button"
              size="lg"
              variant="outline"
              className={navigationClass}
              onClick={onPrevious}
              disabled={session?.answerControlsLocked || loadingPrevious || loadingSubmit}
            >
              {loadingPrevious ? <Spinner /> : "이전"}
            </Button>
          )}
          <Button
            type="submit"
            form={session?.answerFormId}
            size="lg"
            className={navigationClass}
            disabled={
              session?.answerControlsLocked ||
              disabledSubmit ||
              loadingSubmit ||
              loadingPrevious
            }
          >
            {loadingSubmit ? <Spinner /> : submitLabel}
          </Button>
        </div>

        {isMock && (
          <Button
            type="button"
            variant="link"
            className="w-full text-center text-xs text-gray-500 underline"
            disabled={session?.answerControlsLocked}
            onClick={() => setIsOpenMockEndDialog(true)}
          >
            그만하고 채점하기
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {isOpenMockEndDialog && (
        <ResultDialog
          isResultOpen={isOpenMockEndDialog}
          setIsResultOpen={setIsOpenMockEndDialog}
          result={null}
        />
      )}
      <div aria-hidden="true" style={{ height: barHeight }} />
      {session?.submitBarContainer
        ? createPortal(bar, session.submitBarContainer)
        : bar}
    </>
  );
};

const SessionSubmitButton = ({ isFirst, ...props }: Omit<SubmitButtonProps, "isSession">) => {
  const sessionType = useQuestionSessionStore(state => state.session.type);
  const hasMoreQuestions = useQuestionSessionStore(state => state.hasMoreQuestions);
  const isQuestionLoading = useQuestionSessionStore(state => state.isQuestionLoading);
  const session = useSessionDrafts();

  if (session && !session.submitBarContainer) return null;

  return (
    <SubmitBar
      {...props}
      loadingPrevious={props.loadingPrevious || isQuestionLoading}
      showPrevious={!isFirst}
      submitLabel={hasMoreQuestions ? "다음" : "확인"}
      isMock={sessionType === "MOCK"}
      session={session}
    />
  );
};

const SubmitButton = ({ isSession, ...props }: SubmitButtonProps) =>
  isSession ? (
    <SessionSubmitButton {...props} />
  ) : (
    <SubmitBar {...props} submitLabel="제출" />
  );

export default SubmitButton;
