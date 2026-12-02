import { CircleHelp, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  ReviewBucket,
  ReviewCounts,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import { cn } from "@/lib/utils";
import { importPanel } from "../ImportPage";
import { bucketLabels } from "./review-labels";

export function ReviewTopBar({
  bucket,
  counts,
  position,
  onBucket,
  onList,
  onHelp,
}: {
  bucket: ReviewBucket;
  counts?: ReviewCounts;
  position?: { index: number; total: number };
  onBucket: (bucket: ReviewBucket) => void;
  onList?: () => void;
  onHelp?: () => void;
}) {
  return (
    <header className={cn(importPanel, "grid gap-3 p-4 sm:p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tabular-nums">
          {position?.index
            ? `${bucketLabels[bucket]} 문제 ${position.total}개 중 ${position.index}번째`
            : bucketLabels[bucket]}
        </h2>
        <div className="flex flex-wrap gap-1">
          {onList && (
            <Button type="button" variant="ghost" size="sm" onClick={onList}>
              <List aria-hidden="true" /> 문제 목록
            </Button>
          )}
          {onHelp && (
            <Button type="button" variant="ghost" size="sm" onClick={onHelp}>
              <CircleHelp aria-hidden="true" /> 도움말
            </Button>
          )}
        </div>
      </div>
      <div role="group" aria-label="문제 묶음" className="flex flex-wrap gap-2">
        {(Object.keys(bucketLabels) as ReviewBucket[]).map((key) => (
          <Button
            key={key}
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={key === bucket}
            className={cn(
              "tabular-nums",
              key === bucket &&
                "border-indigo-500 font-semibold text-indigo-900 dark:text-indigo-200",
            )}
            onClick={() => onBucket(key)}
          >
            {bucketLabels[key]} {counts?.[key] ?? 0}
          </Button>
        ))}
      </div>
      {!!counts?.supportedTotal && (
        <progress
          aria-label="등록할 수 있는 문제의 확인 진행률"
          className="h-1.5 w-full accent-indigo-700"
          value={counts.done}
          max={counts.supportedTotal}
        />
      )}
    </header>
  );
}
