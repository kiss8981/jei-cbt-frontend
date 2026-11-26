import type {
  AnswerEvidence,
  ImportDraft,
} from "@/lib/http/apis/dtos/admin/question-import/review";

export function pickAnswer(
  draft: ImportDraft,
  index: number,
  multiple: boolean,
): ImportDraft | null {
  if (draft.type === "TRUE_FALSE")
    return index === 0 || index === 1
      ? {
          ...draft,
          answers: [{ content: "", orderIndex: 1, isCorrect: index === 0 }],
        }
      : null;
  if (
    !draft.answers[index] ||
    !["MULTIPLE_CHOICE", "MULTIPLE_CHOICE_INPUT"].includes(draft.type)
  )
    return null;
  const answers = draft.answers.map((answer, i) => ({
    ...answer,
    isCorrect: multiple
      ? i === index
        ? !answer.isCorrect
        : answer.isCorrect
      : i === index,
  }));
  return answers.some(({ isCorrect }) => isCorrect)
    ? { ...draft, answers }
    : null;
}

export function answerFromEvidence(
  draft: ImportDraft,
  evidence: AnswerEvidence,
): ImportDraft | null {
  const value = evidence.normalized.normalize("NFKC").trim();
  switch (draft.type) {
    case "TRUE_FALSE":
      return /^(?:true|o|○|참)$/i.test(value)
        ? pickAnswer(draft, 0, false)
        : /^(?:false|x|×|거짓)$/i.test(value)
          ? pickAnswer(draft, 1, false)
          : null;
    case "MULTIPLE_CHOICE":
    case "MULTIPLE_CHOICE_INPUT": {
      const indexes = /^\d+(?:\s*[,;/· ]\s*\d+)*$/u.test(value)
        ? value.split(/[,;/·\s]+/u).map(Number)
        : [];
      if (
        !indexes.length ||
        indexes.some((index) => index < 1 || index > draft.answers.length)
      )
        return null;
      return {
        ...draft,
        answers: draft.answers.map((answer, i) => ({
          ...answer,
          isCorrect: indexes.includes(i + 1),
        })),
      };
    }
    case "SHORT_ANSWER": {
      const raw = evidence.raw.trim();
      if (!raw) return null;
      const variants =
        /^(.*?)\s*\((?:유사|인정|대체)\s*정답\s*[:：]\s*(.*?)\)$/u.exec(raw);
      const suffix = /^([\p{L}]+)\s*\(([\p{L}]+)\)$/u.exec(raw);
      const completed =
        suffix &&
        suffix[2].length - suffix[1].length >= 1 &&
        suffix[2].length - suffix[1].length <= 2 &&
        suffix[2].toLowerCase().endsWith(suffix[1].toLowerCase());
      const words = raw
        .split(/(?<!\d),|,(?!\d{3}(?:\D|$))/u)
        .map((word) => word.trim());
      const isVariantList = words.every(
        (word) =>
          word && !/^(?:[㉠-㉻ⓐ-ⓩⒶ-Ⓩ]|[\p{L}\d][\p{L}\d \t]*[:：])/u.test(word),
      );
      const parts = variants
        ? [
            variants[1].trim(),
            ...variants[2]
              .replace(/[,\s]*등\s*$/u, "")
              .split(/[,;/]/u)
              .map((word) => word.trim()),
          ]
        : completed
          ? [suffix[2], suffix[1]]
          : isVariantList
            ? words
            : [raw];
      if (parts.length === 1 && /^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/u.test(raw))
        parts.push(raw.replace(/,/g, ""));
      return {
        ...draft,
        answers: [...new Set(parts.filter(Boolean))].map((content, index) => ({
          content,
          orderIndex: index + 1,
          isCorrect: true,
        })),
      };
    }
    default:
      return null;
  }
}
