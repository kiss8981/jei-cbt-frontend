import { useQuestionSessionStore } from "@/lib/store/providers/question-session.provider";
import { useState } from "react";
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
};

const SubmitBar = ({
  onPrevious,
  disabledSubmit,
  loadingSubmit,
  loadingPrevious,
  submitLabel,
  showPrevious,
  isMock,
}: SubmitBarProps) => {
  const [isOpenMockEndDialog, setIsOpenMockEndDialog] = useState(false);
  const [barRef, barHeight] = useMeasuredHeight<HTMLDivElement>(
    SUBMIT_BAR_HEIGHT_VAR,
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
      <div ref={barRef} className="fixed inset-x-0 bottom-0 z-50 bg-background">
        <div className="mx-auto w-[calc(100%-2rem)] max-w-[600px] pt-3 pb-[calc(var(--safe-area-inset-bottom,0px)+12px)]">
          <div className={`grid ${showPrevious ? "grid-cols-2" : "grid-cols-1"} gap-3`}>
            {showPrevious && (
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={onPrevious}
                disabled={loadingPrevious || loadingSubmit}
              >
                {loadingPrevious ? <Spinner /> : "이전"}
              </Button>
            )}
            <Button
              type="submit"
              size="lg"
              disabled={disabledSubmit || loadingSubmit || loadingPrevious}
            >
              {loadingSubmit ? <Spinner /> : submitLabel}
            </Button>
          </div>

          {isMock && (
            <Button
              type="button"
              variant="link"
              className="w-full text-center text-xs text-gray-500 underline"
              onClick={() => setIsOpenMockEndDialog(true)}
            >
              그만하고 채점하기
            </Button>
          )}
        </div>
      </div>
    </>
  );
};

const SessionSubmitButton = ({ isFirst, ...props }: Omit<SubmitButtonProps, "isSession">) => {
  const sessionType = useQuestionSessionStore(state => state.session.type);
  const hasMoreQuestions = useQuestionSessionStore(state => state.hasMoreQuestions);
  const isQuestionLoading = useQuestionSessionStore(state => state.isQuestionLoading);

  return (
    <SubmitBar
      {...props}
      loadingPrevious={props.loadingPrevious || isQuestionLoading}
      showPrevious={!isFirst}
      submitLabel={hasMoreQuestions ? "다음" : "확인"}
      isMock={sessionType === "MOCK"}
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
