import { useEffect, useRef, useState } from "react";

/**
 * 요소의 실제 높이(px)를 잰다.
 * 화면 아래에 고정된 단추 영역이 본문을 덮지 않도록, 본문 끝에 같은 높이의 빈자리를 두는 데 쓴다.
 * (보기 개수나 글자 크기에 따라 높이가 달라지므로 숫자를 박아 두지 않고 잰다.)
 */
export function useMeasuredHeight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setHeight(element.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, height] as const;
}
