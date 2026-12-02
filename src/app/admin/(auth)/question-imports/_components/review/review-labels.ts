import type {
  AnswerStatus,
  ImportDuplicate,
  ReviewAction,
  ReviewBucket,
  ReviewStatus,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import {
  QuestionType,
  typeText,
} from "@/lib/http/apis/dtos/common/question-type.enum";

export const reviewLabels: Record<ReviewStatus, string> = {
  PENDING: "확인 전",
  APPROVED: "확인 완료 (등록 대기)",
  HELD: "나중에",
  EXCLUDED: "등록 안 함",
  REGISTERED: "등록됨",
};

export const actionLabels: Record<ReviewAction, string> = {
  APPROVE: "맞아요, 다음 문제",
  HOLD: "나중에 볼게요",
  EXCLUDE: "등록 안 함",
  RESET: "다시 확인하기",
};

export const bucketLabels: Record<ReviewBucket, string> = {
  todo: "확인 필요",
  later: "나중에",
  done: "확인 완료",
  skipped: "등록 안 함",
};

export const answerLabels: Record<AnswerStatus, string> = {
  AGREED: "정답표가 서로 일치해요",
  SINGLE: "정답표 한 곳에서 찾았어요",
  PARTIAL_MISSING: "일부 정답표에 이 번호가 없어요",
  CONFLICT: "정답표마다 답이 달라요",
  NONE: "정답을 찾지 못했어요",
  MANUAL: "직접 고른 정답이에요",
};

const unsupportedLabels: Record<string, string> = {
  LISTENING_AUDIO: "소리를 들어야 풀 수 있는 문제예요.",
  LISTENING_VIDEO: "동영상을 봐야 풀 수 있는 문제예요.",
  DRAG_DROP: "끌어다 놓는 방식의 문제예요.",
  COMBO_BOX: "목록에서 여러 항목을 고르는 방식의 문제예요.",
  COMPOSITE_ANSWER: "답을 여러 칸에 나눠 쓰는 문제예요.",
  DEPENDS_ON_PREVIOUS: "앞 문제의 답을 알아야 풀 수 있는 문제예요.",
  NO_CONTENT: "문제 내용을 읽지 못했어요.",
  OTHER: "지금 시스템에서 지원하지 않는 방식의 문제예요.",
};
export function unsupportedLabel(reason: string | null) {
  return unsupportedLabels[reason ?? "OTHER"] ?? unsupportedLabels.OTHER;
}

export const duplicateLabels: Record<ImportDuplicate["grade"], string> = {
  SAME_UNIT_EXACT: "똑같은 문제가 이미 등록되어 있어요.",
  ANSWER_MISMATCH: "같은 문제가 이미 있는데 정답이 달라요.",
  OTHER_UNIT_EXACT: "다른 능력단위에 똑같은 문제가 있어요.",
  NEAR: "비슷한 문제가 이미 있어요.",
  HINT: "비교할 만한 문제가 있어요.",
};

export const issueLabels: Record<string, string> = {
  TITLE_EMPTY: "문제 글이 비어 있어요.",
  CHOICES_TOO_FEW: "보기가 두 개보다 적어요.",
  CHOICE_EMPTY: "내용이 비어 있는 보기가 있어요.",
  ANSWER_UNCONFIRMED: "정답을 골라 주세요.",
  ANSWER_OUT_OF_RANGE: "정답이 보기와 맞지 않아요. 정답을 골라 주세요.",
  BLANK_MISMATCH: "빈칸 개수와 정답 개수가 맞지 않아요.",
  UNIT_UNRESOLVED: "어느 능력단위에 넣을지 골라 주세요.",
  ASSET_MISSING: "그림을 불러오지 못했어요.",
  DUPLICATE_BLOCKED: duplicateLabels.SAME_UNIT_EXACT,
  TEXT_MISMATCH: "AI가 읽은 글이 원본과 조금 달라요. 원본과 비교해 주세요.",
  CHOICE_PARSE_FALLBACK: "보기가 원본과 같이 나뉘었는지 확인해 주세요.",
  CHOICE_IMAGE_AMBIGUOUS: "보기와 그림의 짝이 맞는지 확인해 주세요.",
  TABLE_AS_TEXT: "표를 그림으로 만들지 못해 글로 넣었어요.",
  TYPE_NEEDS_CHECK: "문제 종류가 맞는지 확인해 주세요.",
  EQUATION_PRESENT: "수식이 들어 있어요. 제대로 보이는지 확인해 주세요.",
  UNRENDERED_SHAPES:
    "원본의 도형 일부를 옮기지 못했어요. 원본과 비교해 주세요.",
  ANSWER_OPEN_ENDED: "정답표에 “등”이 있어 적힌 답만 정답으로 넣었어요.",
  ANSWER_PARTIAL_MISSING: answerLabels.PARTIAL_MISSING,
  LOW_CONFIDENCE:
    "AI가 확인하기 어려워 한 문제예요. 원본과 꼼꼼히 비교해 주세요.",
  OCR_TEXT: "스캔한 문서라 글자를 잘못 읽었을 수 있어요.",
  CHOICE_COUNT_UNUSUAL: "보기 개수가 보통(4~5개)과 달라요.",
  APPROVAL_RESET: "내용이 바뀌어서 다시 확인이 필요해요.",
  ANSWER_SPLIT_BY_COMMA: "쉼표로 나뉜 정답을 각각 정답으로 넣었어요.",
  OPTION_TEXT_FROM_IMAGE:
    "보기 일부를 그림에서 읽었어요. 글자가 맞는지 확인해 주세요.",
  CONVERT_PAIR_MISMATCH:
    "AI가 고른 짝과 정답표가 달라 정답표대로 넣었어요. 확인해 주세요.",
};

/** 문제 종류 이름은 문제 목록·수정 화면과 같은 말을 쓴다. */
export const questionTypeLabels = {
  MULTIPLE_CHOICE: typeText(QuestionType.MULTIPLE_CHOICE),
  MULTIPLE_CHOICE_INPUT: typeText(QuestionType.MULTIPLE_CHOICE_INPUT),
  MATCHING: typeText(QuestionType.MATCHING),
  TRUE_FALSE: typeText(QuestionType.TRUE_FALSE),
  SHORT_ANSWER: typeText(QuestionType.SHORT_ANSWER),
  MULTIPLE_SHORT_ANSWER: typeText(QuestionType.MULTIPLE_SHORT_ANSWER),
  INTERVIEW: typeText(QuestionType.INTERVIEW),
};

export function choiceMarker(index: number) {
  return index > 0 && index <= 20
    ? String.fromCodePoint(0x245f + index)
    : `${index}번`;
}

export const finishLabel = "이 가져오기 끝내기";
export const sectionKindLabels: Record<string, string> = {
  QUESTIONS: "문제",
  ANSWER_KEY: "정답표",
  ITEM_METADATA: "문제 상세 정보",
  LISTENING_SCRIPT: "듣기 대본",
  EXPLANATIONS: "해설",
  COVER: "표지",
  TOC: "목차",
  OTHER: "그 밖의 자료",
};
export const structureLabel = "문제 구성 고치기";
export const revertLabel = "AI가 처음 읽은 내용으로 되돌리기";
export const registerLabel = (count: number) =>
  `${count.toLocaleString("ko-KR")}문제 등록하기`;
