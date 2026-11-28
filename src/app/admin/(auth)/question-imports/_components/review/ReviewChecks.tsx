import Link from "next/link";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { useUnits } from "@/app/admin/_hooks/apis/useUnits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { importPanel } from "../ImportPage";
import type { Check, CheckAction } from "./review-checks";

function UnitSelect({
  assign,
  disabled,
}: {
  assign: (id: number) => void;
  disabled: boolean;
}) {
  const { units } = useUnits({ page: 1, limit: 1000 });
  return (
    <select
      aria-label="능력단위 고르기"
      value=""
      className="min-h-8 max-w-full rounded border px-2 text-sm"
      disabled={disabled}
      onChange={(event) => {
        if (event.target.value) assign(Number(event.target.value));
      }}
    >
      <option value="">능력단위 고르기</option>
      {units.map((unit) => (
        <option value={unit.id} key={unit.id}>
          {unit.name}
        </option>
      ))}
    </select>
  );
}

export function ReviewChecks({
  checks,
  disabled,
  onAction,
  assign,
}: {
  checks: Check[];
  disabled: boolean;
  onAction: (action: CheckAction) => void;
  assign: (id: number) => void;
}) {
  if (!checks.length) return null;
  return (
    <section
      className={cn(importPanel, "space-y-3 p-4 sm:p-5")}
      aria-labelledby="review-checks-title"
    >
      <h3 id="review-checks-title" className="font-semibold">
        확인할 것
      </h3>
      <ul className="divide-y">
        {checks.map((check) => {
          const Icon = check.resolved
            ? CircleCheck
            : check.tone === "info"
              ? Info
              : CircleAlert;
          return (
            <li key={check.id} className="flex gap-3 py-3 first:pt-1 last:pb-0">
              <Icon
                aria-hidden="true"
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  check.resolved
                    ? "text-emerald-700 dark:text-emerald-300"
                    : check.tone === "block"
                      ? "text-destructive"
                      : check.tone === "warn"
                        ? "text-amber-800 dark:text-amber-300"
                        : "text-indigo-700 dark:text-indigo-300",
                )}
              />
              <div className="min-w-0 space-y-1.5">
                <p className="text-sm font-medium">
                  <span className="sr-only">
                    {check.resolved
                      ? "해결됨. "
                      : check.tone === "block"
                        ? "해결 필요. "
                        : ""}
                  </span>
                  {check.title}
                </p>
                {check.detail && (
                  <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                    {check.detail}
                  </p>
                )}
                {!!check.actions.length && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {check.actions.map((action) => {
                      if (action.kind === "assignUnit")
                        return (
                          <UnitSelect
                            key={action.label}
                            disabled={disabled}
                            assign={assign}
                          />
                        );
                      if (action.kind === "existing")
                        return (
                          <Button
                            key={action.label}
                            asChild
                            variant="outline"
                            size="sm"
                          >
                            <Link
                              href={`/admin/questions/${action.questionId}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {action.label}
                            </Link>
                          </Button>
                        );
                      const writes =
                        action.kind !== "answerSheet" &&
                        action.kind !== "compare" &&
                        action.kind !== "optionImages";
                      return (
                        <Button
                          key={action.label}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-auto max-w-full whitespace-normal text-start"
                          disabled={writes && disabled}
                          onClick={() => onAction(action)}
                        >
                          {action.label}
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
