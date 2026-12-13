import { useEffect, useRef, useState } from "react";

/** 화면 아래 이전·제출 단추 줄의 실제 높이를 담는 CSS 변수. */
export const SUBMIT_BAR_HEIGHT_VAR = "--answer-submit-height";
/** 답 고르는 단추까지 포함한 아래 고정 영역 전체 높이를 담는 CSS 변수(단추가 없으면 비어 있다). */
export const KEYPAD_BAND_HEIGHT_VAR = "--answer-keypad-height";
export const MOCK_ANSWER_SHEET_HEIGHT_VAR = "--mock-answer-sheet-height";
export const ANSWER_CONTROLS_HEIGHT = `max(var(${SUBMIT_BAR_HEIGHT_VAR}, 64px), var(${KEYPAD_BAND_HEIGHT_VAR}, 0px))`;

/**
 * 요소의 실제 높이(px)를 잰다.
 * 화면 아래에 고정된 단추 영역이 본문을 덮지 않도록, 본문 끝에 같은 높이의 빈자리를 두는 데 쓴다.
 * (보기 개수나 글자 크기에 따라 높이가 달라지므로 숫자를 박아 두지 않고 잰다.)
 *
 * cssVar를 주면 같은 값을 문서의 CSS 변수로도 내보낸다.
 * 다른 컴포넌트(시간 표시 등)가 고정 영역 바로 위에 자리 잡는 데 쓴다.
 */
export function useMeasuredHeight<T extends HTMLElement>(cssVar?: string) {
  const ref = useRef<T>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const root = document.documentElement;
    const update = () => {
      setHeight(element.offsetHeight);
      if (cssVar) root.style.setProperty(cssVar, `${element.offsetHeight}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element, { box: "border-box" });
    return () => {
      observer.disconnect();
      if (cssVar) root.style.removeProperty(cssVar);
    };
  }, [cssVar]);

  return [ref, height] as const;
}
