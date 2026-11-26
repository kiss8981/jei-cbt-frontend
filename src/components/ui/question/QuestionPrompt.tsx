import type { ReactNode } from "react";
import { Separator } from "../separator";
import { QuestionGroupCard, QuestionGroupData, QuestionPhoto, QuestionPhotoGrid } from "./QuestionGroupCard";

export type { QuestionGroupData, QuestionPhoto } from "./QuestionGroupCard";

interface QuestionPromptProps {
  question: string;
  additionalText?: string | null;
  photos?: QuestionPhoto[] | null;
  group?: QuestionGroupData | null;
  children?: ReactNode;
}

export const QuestionPrompt = ({ question, additionalText, photos, group, children }: QuestionPromptProps) => (
  <div className="space-y-3">
    {group && <QuestionGroupCard group={group} />}
    <div className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 whitespace-pre-wrap">
        {question}{children}
      </h2>
      {additionalText && <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">{additionalText}</p>}
    </div>
    <QuestionPhotoGrid photos={photos} />
    <Separator className="mt-2 mb-3" />
  </div>
);
