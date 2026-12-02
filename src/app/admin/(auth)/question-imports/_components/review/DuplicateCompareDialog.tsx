import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  ImportDuplicate,
  ImportItem,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import { textDifference } from "@/utils/text-diff";
import { duplicateLabels } from "./review-labels";

export function DuplicateCompareDialog({
  item,
  match,
  onClose,
}: {
  item: ImportItem;
  match: ImportDuplicate | null;
  onClose: () => void;
}) {
  const other = match?.existing ?? match?.item;
  const highlight = (left: string, right: string, side: number) => {
    const difference = textDifference(left, right)[side];
    return (
      <>
        {difference.before}
        <strong className="underline decoration-amber-600 decoration-2 underline-offset-2">
          {difference.change}
        </strong>
        {difference.after}
      </>
    );
  };
  return (
    <Dialog
      open={!!match}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
        <DialogTitle>문제 비교</DialogTitle>
        <DialogDescription>
          {match && duplicateLabels[match.grade]}
        </DialogDescription>
        {match?.questionId && (
          <Link
            className="text-sm underline"
            href={`/admin/questions/${match.questionId}`}
            target="_blank"
            rel="noreferrer"
          >
            기존 문제 열기
          </Link>
        )}
        {match?.notes.length ? (
          <p className="text-sm text-muted-foreground">
            {match.notes.join(" · ")}
          </p>
        ) : null}
        {other && (
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            {[item.draft, other].map((draft, index) => (
              <section
                key={index}
                className="min-w-0 space-y-2 rounded-lg border p-3"
              >
                <h4 className="font-semibold">
                  {index ? "비교할 문제" : "이번에 가져온 문제"}
                </h4>
                <p className="whitespace-pre-wrap break-words">
                  {highlight(item.draft.title, other.title, index)}
                </p>
                <ol className="list-decimal space-y-1 ps-5">
                  {draft.answers.map((answer, i) => (
                    <li key={i} className="break-words">
                      {highlight(
                        item.draft.answers[i]?.content ?? "",
                        other.answers[i]?.content ?? "",
                        index,
                      )}
                      {answer.isCorrect && <strong> · 정답</strong>}
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
