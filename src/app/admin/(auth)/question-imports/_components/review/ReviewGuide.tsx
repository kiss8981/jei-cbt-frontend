import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { importPanel } from "../ImportPage";

export const guideKey = "question-import-review-guide-dismissed";

export function ReviewGuide({ dismiss }: { dismiss: () => void }) {
  return (
    <section
      className={cn(importPanel, "space-y-3 p-4 sm:p-5")}
      aria-labelledby="review-guide-title"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 id="review-guide-title" className="font-semibold">
          문제를 확인하는 방법
        </h3>
        <Button variant="ghost" size="sm" onClick={dismiss}>
          닫기
        </Button>
      </div>
      <ol className="list-decimal space-y-1 ps-5 text-sm">
        <li>왼쪽 원본과 오른쪽 학생 화면을 비교해요.</li>
        <li>맞으면 ‘맞아요, 다음 문제’를 눌러요.</li>
        <li>확인한 문제는 화면 아래에서 등록해요.</li>
      </ol>
      <p className="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
        <strong>단축키</strong> A 또는 Enter 확인 완료 · H 나중에 · X 등록 안 함
        · J/K 다음/이전 문제 · E 고치기
      </p>
    </section>
  );
}
