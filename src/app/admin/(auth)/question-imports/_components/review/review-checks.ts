import type {
  AnswerEvidence,
  ImportDuplicate,
  ImportItem,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import {
  actionLabels,
  answerLabels,
  choiceMarker,
  duplicateLabels,
  issueLabels,
  unsupportedLabel,
} from "./review-labels";

export type CheckAction = { label: string } & (
  | { kind: "answer"; evidence: AnswerEvidence }
  | { kind: "compare"; match: ImportDuplicate }
  | { kind: "duplicateDecision"; decision: "REGISTER" | "SKIP" | "NONE" }
  | { kind: "existing"; questionId: number }
  | { kind: "stem"; title: string }
  | { kind: "optionImages" }
  | { kind: "answerSheet" | "edit" | "assignUnit" | "moveImage" }
);

export type Check = {
  id: string;
  tone: "block" | "warn" | "info";
  title: string;
  detail?: string;
  actions: CheckAction[];
  resolved?: boolean;
};

const answerSheet = { kind: "answerSheet", label: "정답표 보기" } as const;
const edit = { kind: "edit", label: "고치기" } as const;
const optionImages = {
  kind: "optionImages",
  label: "원래 보기 그림 보기",
} as const;
const editIssues = new Set([
  "TITLE_EMPTY",
  "CHOICES_TOO_FEW",
  "CHOICE_EMPTY",
  "BLANK_MISMATCH",
  "ASSET_MISSING",
  "TABLE_AS_TEXT",
  "TYPE_NEEDS_CHECK",
  "ANSWER_OPEN_ENDED",
  "ANSWER_SPLIT_BY_COMMA",
]);
const order = [
  "SAME_UNIT_EXACT",
  "ANSWER_MISMATCH",
  "OTHER_UNIT_EXACT",
  "NEAR",
];

export function buildChecks(item: ImportItem): Check[] {
  if (item.support === "UNSUPPORTED")
    return [
      {
        id: "unsupported",
        tone: "block",
        title: "이 문제는 등록할 수 없어요.",
        detail:
          item.issues?.find(({ code }) => code === "CONVERT_SKIPPED")
            ?.message ?? unsupportedLabel(item.unsupportedReason),
        actions: [],
      },
    ];
  const checks: Check[] = [];
  const duplicates = (item.duplicates ?? []).filter(
    ({ grade }) => grade !== "HINT",
  );
  const addDuplicates = (grades: string[]) => {
    for (const grade of grades) {
      for (const [index, match] of duplicates.entries()) {
        if (match.grade !== grade) continue;
        const exact = grade === "SAME_UNIT_EXACT";
        const resolved = !exact && item.duplicateDecision === "REGISTER";
        const comparable = match.existing ?? match.item;
        const correct = (answers: { isCorrect: boolean }[]) =>
          answers
            .flatMap((answer, i) =>
              answer.isCorrect ? [choiceMarker(i + 1)] : [],
            )
            .join(", ");
        const comparison =
          grade === "ANSWER_MISMATCH" &&
          comparable &&
          item.draft.type === "MULTIPLE_CHOICE"
            ? `기존 ${correct(comparable.answers) || "—"} / 이번 ${correct(item.draft.answers) || "—"}`
            : match.notes.join(" ");
        const actions: CheckAction[] = resolved
          ? [{ kind: "duplicateDecision", decision: "NONE", label: "되돌리기" }]
          : exact
            ? match.questionId
              ? [
                  {
                    kind: "existing",
                    questionId: match.questionId,
                    label: "기존 문제 보기",
                  },
                ]
              : [{ kind: "compare", match, label: "비교 보기" }]
            : [
                { kind: "compare", match, label: "비교 보기" },
                {
                  kind: "duplicateDecision",
                  decision: "REGISTER",
                  label:
                    grade === "ANSWER_MISMATCH"
                      ? "이번 정답이 맞아요, 등록"
                      : "그래도 등록",
                },
                {
                  kind: "duplicateDecision",
                  decision: "SKIP",
                  label: actionLabels.EXCLUDE,
                },
              ];
        checks.push({
          id: `duplicate-${index}`,
          tone: "block",
          title: resolved
            ? "그래도 등록하기로 했어요."
            : duplicateLabels[match.grade],
          detail: comparison || undefined,
          actions,
          resolved,
        });
      }
    }
  };
  addDuplicates(order.slice(0, 2));
  if (item.answerStatus === "NONE") {
    const choice = [
      "MULTIPLE_CHOICE",
      "MULTIPLE_CHOICE_INPUT",
      "TRUE_FALSE",
    ].includes(item.draft.type);
    checks.push({
      id: "no-answer",
      tone: "block",
      title: choice
        ? "정답을 찾지 못했어요. 오른쪽에서 정답인 보기를 눌러 주세요."
        : "정답을 찾지 못했어요. [고치기]를 눌러 정답을 써 주세요.",
      actions: choice ? [] : [edit],
    });
  }
  if (item.answerStatus === "CONFLICT") {
    const seen = new Set<string>();
    const choices = (item.answerEvidence ?? []).flatMap(
      (evidence): CheckAction[] => {
        if (seen.has(evidence.normalized)) return [];
        seen.add(evidence.normalized);
        return [
          {
            kind: "answer",
            label: `${evidence.raw} · ${evidence.label}`,
            evidence,
          },
        ];
      },
    );
    checks.push({
      id: "answer-conflict",
      tone: "block",
      title: "정답표마다 정답이 달라요. 맞는 정답을 골라 주세요.",
      actions: [...choices, answerSheet],
    });
  }
  addDuplicates(order.slice(2));

  const issues = item.issues.filter(
    ({ code }) =>
      !(
        (code === "ANSWER_UNCONFIRMED" &&
          ["NONE", "CONFLICT"].includes(item.answerStatus)) ||
        (code === "ANSWER_PARTIAL_MISSING" &&
          item.answerStatus === "PARTIAL_MISSING") ||
        (code === "DUPLICATE_BLOCKED" &&
          duplicates.some(({ grade }) => grade === "SAME_UNIT_EXACT"))
      ),
  );
  const fromIssues = (severity: "error" | "warning" | "info") =>
    issues
      .filter((issue) => issue.severity === severity)
      .filter((issue) => issue.code !== "STEM_REWRITTEN")
      .map((issue): Check => ({
        id: issue.code,
        tone:
          severity === "error"
            ? "block"
            : severity === "warning"
              ? "warn"
              : "info",
        title: issueLabels[issue.code] ?? issue.message,
        actions:
          issue.code === "TYPE_CONVERTED"
            ? [optionImages]
            : issue.code === "OPTION_TEXT_FROM_IMAGE"
              ? [optionImages, edit]
              : issue.code === "CONVERT_PAIR_MISMATCH"
                ? [answerSheet]
                : issue.code === "UNIT_UNRESOLVED"
                  ? [{ kind: "assignUnit", label: "능력단위 고르기" }]
                  : issue.code === "CHOICE_IMAGE_AMBIGUOUS"
                    ? [{ kind: "moveImage", label: "그림 위치 바꾸기" }]
                    : editIssues.has(issue.code)
                      ? [edit]
                      : [],
      }));
  checks.push(...fromIssues("error"));
  if (item.answerStatus === "PARTIAL_MISSING")
    checks.push({
      id: "partial-answer",
      tone: "warn",
      title: answerLabels.PARTIAL_MISSING,
      detail: item.answerEvidence?.[0]
        ? `정답 ${item.answerEvidence[0].raw}이 맞는지 확인해 주세요.`
        : undefined,
      actions: [answerSheet],
    });
  checks.push(...fromIssues("warning"), ...fromIssues("info"));
  const original = item.issues.find(({ code }) => code === "STEM_REWRITTEN")
    ?.data?.original;
  if (typeof original === "string" && item.draft.title !== original) {
    checks.push({
      id: "stem-rewritten",
      tone: "info",
      title: "문제 문장의 끝을 우리 화면에 맞게 바꿨어요.",
      detail: `원래 문장 · ${original}`,
      actions: [
        { kind: "stem", title: original, label: "원래 문장으로 되돌리기" },
      ],
    });
  } else {
    const stem = item.stemReview;
    if (stem)
      checks.push({
        id: "old-stem",
        tone: "info",
        title: "문장이 예전 방식으로 푸는 방법을 말하고 있어요.",
        actions: [
          ...(stem.suggestion
            ? [
                {
                  kind: "stem" as const,
                  title: stem.suggestion,
                  label: `‘${stem.replacement}’로 바꾸기`,
                },
              ]
            : []),
          { ...edit, label: "직접 고치기" },
        ],
      });
  }
  return checks;
}
