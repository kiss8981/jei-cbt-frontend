import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  ImportItem,
  ReviewAction,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import { cn } from "@/lib/utils";
import { importPanel } from "../ImportPage";
import { actionLabels } from "./review-labels";
import type { ReactNode } from "react";

export function ReviewActions({
  item,
  blockers,
  dirty,
  busy,
  move,
  decide,
  structure,
}: {
  item: ImportItem;
  blockers: number;
  dirty: boolean;
  busy: boolean;
  move: (id: number) => void;
  decide: (action: ReviewAction) => void;
  structure?: ReactNode;
}) {
  const pending =
    item.reviewStatus === "PENDING" || item.reviewStatus === "HELD";
  const canApprove =
    pending && item.support === "SUPPORTED" && !blockers && !dirty && !busy;
  const waiting = item.reviewStatus === "APPROVED";
  const registered = item.reviewStatus === "REGISTERED";
  return (
    <footer
      className={cn(
        importPanel,
        "sticky bottom-0 z-10 flex flex-wrap items-center gap-x-3 gap-y-2 bg-background p-3",
      )}
    >
      {item.prevId ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => move(item.prevId!)}
        >
          <ArrowLeft aria-hidden="true" /> 이전 문제
        </Button>
      ) : (
        <span className="text-xs text-muted-foreground">이 묶음의 첫 문제</span>
      )}
      {structure}
      <div className="ms-auto flex flex-wrap items-center gap-2">
        {registered && item.createdQuestionId && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/admin/questions/${item.createdQuestionId}`}>
              등록된 문제 열기
            </Link>
          </Button>
        )}
        {(waiting ||
          (item.reviewStatus === "EXCLUDED" &&
            item.support === "SUPPORTED")) && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={dirty || busy}
            onClick={() => decide("RESET")}
          >
            {actionLabels.RESET}
          </Button>
        )}
        {(pending ||
          (item.support === "UNSUPPORTED" &&
            item.reviewStatus !== "EXCLUDED")) && (
          <Button
            type="button"
            size="sm"
            variant={item.support === "UNSUPPORTED" ? "default" : "ghost"}
            disabled={dirty || busy}
            onClick={() => decide("EXCLUDE")}
          >
            {actionLabels.EXCLUDE}
          </Button>
        )}
        {pending && item.support === "SUPPORTED" && (
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={dirty || busy}
              onClick={() => decide("HOLD")}
            >
              {actionLabels.HOLD}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!canApprove}
              onClick={() => decide("APPROVE")}
            >
              {actionLabels.APPROVE}
              <ArrowRight aria-hidden="true" />
            </Button>
          </>
        )}
        {!pending && item.nextId && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => move(item.nextId!)}
          >
            다음 문제 <ArrowRight aria-hidden="true" />
          </Button>
        )}
      </div>
      {(busy ||
        dirty ||
        (pending && item.support === "SUPPORTED" && blockers > 0)) && (
        <p
          className="w-full text-end text-xs text-muted-foreground"
          role="status"
        >
          {busy
            ? "변경 내용을 저장하는 중이에요."
            : dirty
              ? "고친 내용을 먼저 저장해 주세요."
              : `위의 ‘확인할 것’ ${blockers}개를 먼저 해결해 주세요.`}
        </p>
      )}
    </footer>
  );
}
