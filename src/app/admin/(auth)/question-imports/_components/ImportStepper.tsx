"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, Layers3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImportJob } from "@/lib/http/apis/dtos/admin/question-import/question-import";
import { useImportReviewStore } from "@/lib/store/stores/question-import-review-store";
import { SectionUnitStep } from "./SectionUnitStep";
import { ReviewScreen } from "./review/ReviewScreen";
import { useImportConfirm } from "./useImportConfirm";
import { cn } from "@/lib/utils";
import { importPanel } from "./ImportPage";

const steps = [
  { label: "능력단위 고르기", icon: Layers3 },
  { label: "문제 확인·등록", icon: ClipboardCheck },
];

export function ImportStepper({
  job,
  reload,
  onPendingChange,
  onDirty,
}: {
  job: ImportJob;
  reload: () => Promise<void>;
  onPendingChange: (pending: boolean) => void;
  onDirty: (dirty: boolean) => void;
}) {
  const { phase, phaseTo, openJob, select } = useImportReviewStore();
  const [dirty, setDirty] = useState(false);
  const reportDirty = useCallback(
    (value: boolean) => {
      setDirty(value);
      onDirty(value);
    },
    [onDirty],
  );
  const { confirm, dialog } = useImportConfirm();
  useEffect(
    () => openJob(job.id, job.lastReviewedItemId),
    [job.id, job.lastReviewedItemId, openJob],
  );
  const unresolved = job.sections.some(
    (section) =>
      section.kind === "QUESTIONS" && !section.unitId && !section.newUnitName,
  );
  const go = async (step: number) => {
    if (phase === step) return;
    if (
      dirty &&
      !(await confirm({
        title: "저장하지 않은 수정을 취소할까요?",
        detail: "이동하면 저장하지 않은 수정이 사라져요.",
        action: "취소하고 이동",
      }))
    )
      return;
    setDirty(false);
    onDirty(false);
    phaseTo(step);
  };
  return (
    <div className="grid min-w-0 gap-5">
      <nav
        className={cn(importPanel, "p-3 sm:p-4")}
        aria-label="문제 확인 단계"
      >
        <ol className="grid gap-2 sm:grid-cols-2">
          {steps.map(({ label, icon: Icon }, index) => (
            <li key={label} className="min-w-0">
              <Button
                type="button"
                variant="ghost"
                aria-current={phase === index + 1 ? "step" : undefined}
                disabled={index === 1 && unresolved && phase !== 2}
                className={cn(
                  "h-auto min-h-11 w-full justify-start whitespace-normal border border-transparent py-2 text-start",
                  phase === index + 1 &&
                    "border-indigo-400 font-semibold text-indigo-900 dark:border-indigo-500 dark:text-indigo-200",
                )}
                onClick={() => void go(index + 1)}
              >
                <Icon aria-hidden="true" /> {label}
              </Button>
            </li>
          ))}
        </ol>
        {unresolved && phase !== 2 && (
          <p className="mt-2 text-xs text-muted-foreground">
            문제 확인을 시작하려면 먼저 능력단위를 골라 주세요.
          </p>
        )}
      </nav>
      {phase === 1 && (
        <SectionUnitStep
          job={job}
          reload={reload}
          onSelect={select}
          next={() => void go(2)}
        />
      )}
      {phase === 2 && (
        <ReviewScreen
          job={job}
          reload={reload}
          onPendingChange={onPendingChange}
          onDirty={reportDirty}
        />
      )}
      {dialog}
    </div>
  );
}
