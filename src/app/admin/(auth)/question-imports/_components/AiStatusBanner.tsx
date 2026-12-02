"use client";

import { useQuestionImportStatus } from "@/app/admin/_hooks/apis/useQuestionImport";
import { CircleAlert, CircleCheck, Clock3, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AiStatusBanner() {
  const { data, error, isValidating, mutate } = useQuestionImportStatus();
  const ready = data?.loggedIn && !error;
  const pending = !data && !error;
  const Icon = ready ? CircleCheck : pending ? Clock3 : CircleAlert;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 px-3 py-2 text-sm sm:px-4 dark:border-border">
      <div
        role="status"
        className="flex min-w-0 flex-1 items-start gap-2.5 py-1"
      >
        <Icon
          aria-hidden="true"
          className={cn(
            "mt-0.5 size-4 shrink-0",
            ready && "text-emerald-700 dark:text-emerald-300",
            pending && "text-muted-foreground",
            !ready && !pending && "text-amber-700 dark:text-amber-300",
          )}
        />
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 leading-relaxed">
          <span className="font-medium">
            {error
              ? "AI 연결 상태를 불러오지 못했어요."
              : pending
                ? "AI 연결을 확인하고 있어요."
                : ready
                  ? "AI를 쓸 수 있어요."
                  : "지금은 AI를 쓸 수 없어요. 담당자에게 알려 주세요."}
          </span>
          {/* 서버가 알려 주는 까닭은 담당자가 볼 수 있게 작은 글씨로 남긴다. */}
          {!error && !pending && !ready && data?.message && (
            <span className="text-xs text-muted-foreground">
              담당자용 안내 · {data.message}
            </span>
          )}
          {/* 도구 버전은 선생님에게 필요 없는 정보라 화면에는 쓰지 않는다(화면 낭독기와 문의 대응용으로만 남김). */}
          {ready && data?.cliVersion && (
            <span className="sr-only">분석 도구 버전 {data.cliVersion}</span>
          )}
        </div>
      </div>
      {!ready && !pending && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isValidating}
          onClick={() => void mutate().catch(() => undefined)}
        >
          <RotateCw aria-hidden="true" />
          다시 확인
        </Button>
      )}
    </div>
  );
}
