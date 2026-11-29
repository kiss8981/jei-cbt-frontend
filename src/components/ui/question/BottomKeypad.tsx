import { PropsWithChildren } from "react";
import { useQuestionSessionStore } from "@/lib/store/providers/question-session.provider";
import { useMeasuredHeight } from "./useMeasuredHeight";

/** 아래 깔리는 이전·제출 단추 줄의 높이(px). 답 고르는 단추는 그 바로 위에 붙는다. */
const SUBMIT_BAR = 55;
/**
 * 모의고사에서만 나오는 '그만하고 채점하기' 줄의 높이(px).
 * 제출 단추 줄에 배경이 깔려 있어서, 이 값이 실제 높이(36)보다 작으면 답 고르는 단추의 아래쪽이 가려진다.
 */
const MOCK_LINK = 36;

function Keypad({ children, offset }: PropsWithChildren<{ offset: number }>) {
  const [ref, height] = useMeasuredHeight<HTMLDivElement>();

  return (
    <>
      {/* 고정된 단추에 마지막 보기가 가려지지 않게, 본문 끝에 같은 높이만큼 자리를 비워 둔다. */}
      <div aria-hidden="true" style={{ height }} />
      {/* 배경을 깔아야 아래로 지나가는 본문이 단추 사이로 비쳐 보이지 않는다. */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background"
        style={{
          paddingBottom: `calc(var(--safe-area-inset-bottom, 0px) + ${offset}px)`,
        }}
        role="group"
        aria-label="답변 선택 및 제출"
      >
        <div
          ref={ref}
          className="mx-auto flex max-w-[600px] justify-end px-4 py-3"
        >
          {children}
        </div>
      </div>
    </>
  );
}

function SessionKeypad({ children }: PropsWithChildren) {
  const sessionType = useQuestionSessionStore(state => state.session?.type);

  return (
    <Keypad offset={SUBMIT_BAR + (sessionType === "MOCK" ? MOCK_LINK : 0)}>
      {children}
    </Keypad>
  );
}

export default function BottomKeypad({
  children,
  isSession,
}: PropsWithChildren & {
  isSession: boolean;
}) {
  return isSession ? (
    <SessionKeypad>{children}</SessionKeypad>
  ) : (
    <Keypad offset={SUBMIT_BAR}>{children}</Keypad>
  );
}
