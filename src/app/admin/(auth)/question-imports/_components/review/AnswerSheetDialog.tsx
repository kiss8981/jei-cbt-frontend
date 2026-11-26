import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ImportItem } from "@/lib/http/apis/dtos/admin/question-import/review";
import { PdfPageView } from "../CropEditor";
import { SourceBlocks } from "./ReviewSource";
import { answerLabels } from "./review-labels";

export function AnswerSheetDialog({
  item,
  jobId,
  open,
  onClose,
}: {
  item: ImportItem;
  jobId: number;
  open: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const entry = item.answerEvidence[index];
  const ref = entry?.ref;
  const blocks =
    ref && "blockId" in ref
      ? item.answerSourceBlocks.filter((block) => block.id === ref.blockId)
      : [];
  const pages =
    ref && "page" in ref
      ? (item.answerPages ?? []).filter(
          (page) => page.page === ref.page && page.label === entry?.label,
        )
      : [];
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
        <DialogTitle>정답표 보기</DialogTitle>
        <DialogDescription>{answerLabels[item.answerStatus]}</DialogDescription>
        {item.answerEvidence.length ? (
          <div className="flex flex-wrap gap-2">
            {item.answerEvidence.map((answer, i) => (
              <Button
                key={i}
                type="button"
                size="sm"
                variant="outline"
                aria-pressed={index === i}
                className={index === i ? "border-indigo-500" : undefined}
                onClick={() => setIndex(i)}
              >
                {answer.label}
              </Button>
            ))}
          </div>
        ) : (
          <p className="text-sm">이 문제의 정답표 근거가 없어요.</p>
        )}
        {entry && (
          <p className="whitespace-pre-wrap break-words text-sm">
            <strong>{entry.label}</strong> · {entry.raw}
          </p>
        )}
        {pages.map((page) => (
          <PdfPageView
            key={page.assetId}
            jobId={jobId}
            page={page}
            asset={item.assets.find(({ id }) => id === page.assetId)}
          />
        ))}
        {!!blocks.length && ref && "blockId" in ref && (
          <SourceBlocks blocks={blocks} item={item} jobId={jobId} focus={ref} />
        )}
      </DialogContent>
    </Dialog>
  );
}
