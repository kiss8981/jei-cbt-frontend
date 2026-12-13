import { Check, ChevronUp } from "lucide-react";
import { type CSSProperties, memo, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ANSWER_CONTROLS_HEIGHT,
  MOCK_ANSWER_SHEET_HEIGHT_VAR,
  useMeasuredHeight,
} from "@/components/ui/question/useMeasuredHeight";
import { cn } from "@/lib/utils";
import type { MockAnswerSheet as MockAnswerSheetData } from "@/lib/http/apis/app/question-session";

type MockAnswerSheetProps = {
  items: MockAnswerSheetData["items"];
  current: number;
  isNavigating: boolean;
  onSelect: (number: number) => Promise<boolean>;
};

function MockAnswerSheet({
  items,
  current,
  isNavigating,
  onSelect,
}: MockAnswerSheetProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [panelRef] = useMeasuredHeight<HTMLElement>(MOCK_ANSWER_SHEET_HEIGHT_VAR);
  const currentRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const focusAfterSelection = useRef<number | null>(null);
  const listId = useId();
  const summary = `응답 ${items.filter(item => item.answered).length}/${items.length}`;

  useEffect(() => {
    const button = currentRef.current;
    if (button?.getClientRects().length) {
      button.scrollIntoView({ block: "nearest" });
    }
  }, [current, isExpanded]);

  useEffect(() => {
    if (isNavigating || focusAfterSelection.current !== current) return;
    const toggle = toggleRef.current;
    const target = toggle?.getClientRects().length ? toggle : currentRef.current;
    target?.focus({ preventScroll: true });
    focusAfterSelection.current = null;
  }, [current, isExpanded, isNavigating]);

  const selectQuestion = async (number: number) => {
    if (isNavigating) return;
    focusAfterSelection.current = number;
    if (!(await onSelect(number))) {
      focusAfterSelection.current = null;
      return;
    }
    setIsExpanded(false);
  };

  return (
    <>
      <div aria-hidden="true" className="h-[var(--mock-answer-sheet-offset)]" />
      <nav
        ref={panelRef}
        aria-label="모의고사 답안표"
        className="fixed inset-x-0 bottom-[var(--answer-controls-height)] z-40 border-t bg-background lg:inset-x-auto lg:top-[max(1rem,var(--safe-area-inset-top))] lg:right-[max(1rem,calc(50%-34rem))] lg:bottom-auto lg:left-[calc(50%+19.5rem)] lg:rounded-xl lg:border lg:shadow-sm"
        style={{ "--answer-controls-height": ANSWER_CONTROLS_HEIGHT } as CSSProperties}
      >
        <div className="mx-auto flex max-w-[600px] flex-col px-4 lg:max-h-[calc(100dvh-var(--answer-controls-height)-2rem)] lg:px-3">
          <Button
            ref={toggleRef}
            type="button"
            variant="ghost"
            className="h-11 justify-between px-1 lg:hidden"
            aria-expanded={isExpanded}
            aria-controls={listId}
            onClick={() => setIsExpanded(expanded => !expanded)}
          >
            <span>답안표</span>
            <span className="flex items-center gap-2 text-muted-foreground">
              {summary}
              <ChevronUp aria-hidden="true" className={cn(isExpanded && "rotate-180")} />
            </span>
          </Button>
          <div className="hidden items-center justify-between gap-2 py-3 lg:flex">
            <h2 className="text-sm font-semibold">답안표</h2>
            <span className="text-xs text-muted-foreground">{summary}</span>
          </div>

          <ul
            id={listId}
            className={cn(
              "min-h-0 grid-cols-6 gap-1.5 overflow-y-auto overscroll-contain p-1 pb-2 min-[400px]:grid-cols-8 lg:grid lg:grid-cols-4",
              isExpanded ? "grid max-h-[min(34dvh,16rem)] lg:max-h-none" : "hidden",
            )}
          >
            {items.map((item, index) => {
              const number = index + 1;
              const isCurrent = number === current;

              return (
                <li key={item.questionMapId}>
                  <Button
                    ref={isCurrent ? currentRef : undefined}
                    type="button"
                    variant={item.answered ? "default" : "outline"}
                    className={cn(
                      "relative h-11 w-full rounded-full px-0 tabular-nums",
                      isCurrent && "ring-2 ring-blue-600 ring-offset-1 ring-offset-background",
                    )}
                    aria-label={`${number}번, ${item.answered ? "응답 완료" : "미응답"}`}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-disabled={isNavigating || undefined}
                    onClick={() => void selectQuestion(number)}
                  >
                    <span className="leading-none">{number}</span>
                    {item.answered && (
                      <Check aria-hidden="true" className="absolute top-1.25 right-2.25 size-2.25" />
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </>
  );
}

export default memo(MockAnswerSheet);
