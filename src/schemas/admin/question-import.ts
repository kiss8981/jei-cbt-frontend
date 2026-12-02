import { z } from "zod";
import { QuestionType } from "@/lib/http/apis/dtos/common/question-type.enum";

export const importDraftSchema = z.object({
  type: z.enum([
    QuestionType.TRUE_FALSE,
    QuestionType.MULTIPLE_CHOICE,
    QuestionType.MULTIPLE_CHOICE_INPUT,
    QuestionType.MATCHING,
    QuestionType.SHORT_ANSWER,
    QuestionType.MULTIPLE_SHORT_ANSWER,
    QuestionType.INTERVIEW,
  ]),
  title: z.string().max(16000),
  additionalText: z.string().max(16000).nullable(),
  explanation: z.string().max(16000).nullable(),
  answers: z
    .array(
      z.object({
        content: z.string().max(10000),
        isCorrect: z.boolean(),
        orderIndex: z.number().int().nonnegative(),
        rightContent: z.string().max(10000).optional(),
        assetId: z.number().int().positive().nullable().optional(),
      })
    )
    .max(60),
  photoAssetIds: z.array(z.number().int().positive()).max(50),
});
