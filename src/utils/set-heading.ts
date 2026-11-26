/**
 * 원본 문서의 세트 안내 문장(머리말). 예: "[21~24번 문항] 서로 연관된 세트 문항입니다."
 * 백엔드 `src/admin/question-import/assemble/group-passage.ts`와 같은 패턴이다.
 * 예전에 저장된 세트 지문에 남아 있어도 학생에게 보이지 않게 할 때 쓴다.
 */
export const SET_HEADING_PATTERNS: readonly RegExp[] = [
  /^\s*\[\s*(\d{1,4})\s*번?\s*[~∼～〜\-–]\s*(\d{1,4})\s*번?\s*문항\s*\][^\n]*세트\s*문항[^\n]*$/u,
];

export const isSetHeading = (line: string) =>
  SET_HEADING_PATTERNS.some((pattern) => pattern.test(line));

/** 지문 맨 앞의 머리말 줄(과 그 앞 빈 줄)만 감춘다. 다른 줄은 그대로 둔다. */
export function hideLeadingSetHeading(passage: string | null | undefined) {
  if (!passage) return "";
  const lines = passage.split("\n");
  let start = 0;
  while (start < lines.length && (!lines[start].trim() || isSetHeading(lines[start])))
    start++;
  return lines.slice(start).join("\n");
}

/**
 * 관리자 화면용 세트 이름표. 새로 가져온 세트는 "21~24번"처럼 범위만 저장되고,
 * 예전 세트는 원본 머리말이 그대로 있으므로 범위만 꺼낸다.
 */
export function setRangeLabel(title: string | null | undefined) {
  const value = title?.trim();
  if (!value) return null;
  for (const pattern of SET_HEADING_PATTERNS) {
    const match = value.match(pattern);
    if (match) return `${Number(match[1])}~${Number(match[2])}번`;
  }
  return value;
}

/** "세트 · 21~24번 · 3문제" */
export const setDisplayName = (title: string | null | undefined, count: number) =>
  ["세트", setRangeLabel(title), `${count}문제`].filter(Boolean).join(" · ");
