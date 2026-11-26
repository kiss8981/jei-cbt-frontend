import type { QuestionGroupData, QuestionPhoto } from '@/components/ui/question/QuestionGroupCard';
import { Expose } from "class-transformer";

export class GetQuestionSessionResultAppDto {
  @Expose()
  id: number;

  @Expose()
  totalQuestions: number; // 총 문제 수

  @Expose()
  durationMs: number; // 총 진행 시간 (밀리초 단위)

  @Expose()
  correctAnswers: number; // 맞춘 문제 수

  @Expose()
  results: GetQuestionSessionResultItemAppDto[];
}

export class GetQuestionSessionResultItemAppDto {
  @Expose()
  title: string;

  @Expose()
  group?: QuestionGroupData | null;

  @Expose()
  choices?: { id: number; option: string; image?: QuestionPhoto | null }[];

  @Expose()
  questionId: number;

  @Expose()
  isCorrect: boolean;

  @Expose()
  userAnswer: string;

  @Expose()
  correctAnswer: string;

  explanation: string;
}
