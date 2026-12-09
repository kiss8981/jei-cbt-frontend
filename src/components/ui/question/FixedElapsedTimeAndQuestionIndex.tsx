"use client";

import { formatHMS } from "@/utils/formatHMS";
import { ANSWER_CONTROLS_HEIGHT } from "./useMeasuredHeight";

export const FixedElapsedTimeAndQuestionIndex = ({
  ms,
  countdown = false,
  currentIndex,
  total,
  bottomOffset = "0px",
}: {
  ms: number;
  countdown?: boolean;
  currentIndex?: number;
  total?: number;
  bottomOffset?: string;
}) => {
  return (
    <>
      {/* 본문을 끝까지 내렸을 때 이 표시가 마지막 줄을 가리지 않게, 표시 높이만큼 자리를 더 비워 둔다. */}
      <div aria-hidden="true" className="h-12" />
      <div
        className="fixed left-4 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md rounded-full px-4 py-2 shadow-md text-sm font-mono"
        style={{
          // 아래 고정 영역(답 고르는 단추 + 이전·제출 단추)의 실제 높이 바로 위에 띄운다.
          // 숫자를 박아 두면 고정 영역 높이가 달라질 때 겹쳐서 잘려 보인다.
          bottom: `calc(${ANSWER_CONTROLS_HEIGHT} + ${bottomOffset} + 10px)`,
        }}
        key="elapsed-time"
      >
        {countdown && "남은 시간 "}{formatHMS(countdown ? Math.ceil(ms / 1000) : Math.round(ms / 1000))}{" "}
        {currentIndex !== undefined && total !== undefined ? (
          <span className="ml-2 text-gray-500 dark:text-gray-400">
            {currentIndex}번 / {total} 문제
          </span>
        ) : (
          ""
        )}
      </div>
    </>
  );
};
