import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuestionPrompt } from "@/components/ui/question/QuestionPrompt";
import type { ImportItem } from "@/lib/http/apis/dtos/admin/question-import/review";
import { cn } from "@/lib/utils";
import { hideLeadingSetHeading } from "@/utils/set-heading";
import { importPanel } from "../ImportPage";
import { SignedImage } from "../SignedImage";
import { choiceMarker, reviewLabels } from "./review-labels";

export function ReviewResult({
  item,
  jobId,
  onEdit,
  onPick,
  onMultiple,
  multiple = false,
  busy = false,
}: {
  item: ImportItem;
  jobId: number;
  onEdit?: () => void;
  onPick?: (index: number) => void;
  onMultiple?: (value: boolean) => void;
  multiple?: boolean;
  busy?: boolean;
}) {
  const { draft, group } = item;
  const truth = draft.type === "TRUE_FALSE";
  const choice = ["MULTIPLE_CHOICE", "MULTIPLE_CHOICE_INPUT"].includes(
    draft.type,
  );
  const image = (id: number, label: string) => (
    <SignedImage
      key={id}
      jobId={jobId}
      asset={item.assets.find((asset) => asset.id === id) ?? { id }}
      label={label}
    />
  );
  const options = truth
    ? ["O", "X"].map((content, i) => ({
        content,
        isCorrect:
          draft.answers.length > 0 && draft.answers[0].isCorrect === (i === 0),
        assetId: null,
      }))
    : draft.answers;
  const correct = options.flatMap((answer, i) =>
    answer.isCorrect
      ? [choice ? `${choiceMarker(i + 1)} ${answer.content}` : answer.content]
      : [],
  );
  return (
    <section
      className={cn(importPanel, "space-y-4 p-4 sm:p-5")}
      aria-label="학생에게 보일 모습"
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">학생에게 보일 모습</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {reviewLabels[item.reviewStatus]} ·{" "}
            {item.unit.name ?? "능력단위를 아직 안 골랐어요"}
          </p>
        </div>
        {onEdit && (
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            <Pencil aria-hidden="true" /> 고치기
          </Button>
        )}
      </header>
      {group && !group.livePhotos && (
        <section
          aria-label="함께 보는 자료"
          className="space-y-2 rounded-lg border p-3"
        >
          {/* 학생 화면처럼 세트 이름 없이 지문과 그림만 보여 준다. */}
          {hideLeadingSetHeading(group.passage).trim() && (
            <p className="whitespace-pre-wrap break-words text-sm">
              {hideLeadingSetHeading(group.passage)}
            </p>
          )}
          {group.assetIds.map((id) => image(id, "세트에서 함께 보는 그림"))}
        </section>
      )}
      <QuestionPrompt
        question={draft.title}
        additionalText={draft.additionalText}
        group={
          group?.livePhotos
            ? {
                ...group,
                photos: group.livePhotos.map((photo) => ({
                  ...photo,
                  originalFileName: "세트에서 함께 보는 그림",
                })),
              }
            : null
        }
      />
      {draft.photoAssetIds.map((id) => image(id, "문제 그림"))}
      {(truth || choice) && (
        <div className="space-y-2">
          {onPick && (
            <p className="text-sm text-muted-foreground">
              보기를 누르면 그 보기가 정답이 돼요.
            </p>
          )}
          {choice && onMultiple && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={multiple}
                onChange={(event) => onMultiple(event.target.checked)}
              />{" "}
              정답이 여러 개예요
            </label>
          )}
          {options.map((answer, index) => (
            <div
              key={index}
              className={cn(
                "rounded-lg border p-2.5",
                answer.isCorrect &&
                  "border-emerald-600 dark:border-emerald-400",
              )}
            >
              {onPick ? (
                <button
                  type="button"
                  aria-pressed={answer.isCorrect}
                  disabled={busy}
                  className="flex w-full flex-wrap items-baseline gap-2 text-start text-sm focus-visible:outline-indigo-600"
                  onClick={() => onPick(index)}
                >
                  {choice && <strong>{choiceMarker(index + 1)}</strong>}{" "}
                  {answer.content}
                  {answer.isCorrect && (
                    <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      정답
                    </span>
                  )}
                </button>
              ) : (
                <p className="text-sm">
                  {choice && `${choiceMarker(index + 1)} `}
                  {answer.content}
                  {answer.isCorrect && <strong> · 정답</strong>}
                </p>
              )}
              {answer.assetId && image(answer.assetId, "보기 그림")}
            </div>
          ))}
        </div>
      )}
      {draft.type === "MATCHING" && (
        <ul className="space-y-2">
          {draft.answers.map((answer, i) => (
            <li
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm"
              key={i}
            >
              <span className="break-words rounded border p-2">
                {answer.content}
              </span>
              <span
                className="w-8 border-t border-emerald-700"
                aria-label="연결"
              />
              <span className="break-words rounded border p-2">
                {answer.rightContent}
              </span>
            </li>
          ))}
        </ul>
      )}
      {draft.type !== "MATCHING" && (
        <p className="text-sm">
          <strong>정답</strong> {correct[0] || "아직 못 정했어요"}
          {correct.length > 1 &&
            (choice
              ? `, ${correct.slice(1).join(", ")}`
              : ` (그 밖에 인정 ${correct.slice(1).join(", ")})`)}
        </p>
      )}
      {draft.explanation && (
        <p className="whitespace-pre-wrap break-words text-sm">
          <strong>해설</strong> {draft.explanation}
        </p>
      )}
      {(item.metadata?.subArea || item.metadata?.standard) && (
        <details className="text-sm">
          <summary className="cursor-pointer">자세히</summary>
          <p className="mt-2">
            {[item.metadata.subArea, item.metadata.standard]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </details>
      )}
    </section>
  );
}
