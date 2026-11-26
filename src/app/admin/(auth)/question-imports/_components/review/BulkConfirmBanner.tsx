import { useEffect, useState } from "react";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  importMutate,
  importPath,
} from "@/lib/http/apis/admin/question-import";
import { cn } from "@/lib/utils";
import { importPanel } from "../ImportPage";

export function BulkConfirmBanner({
  jobId,
  count,
  disabled,
  refresh,
}: {
  jobId: number;
  count: number;
  disabled: boolean;
  refresh: () => Promise<void>;
}) {
  const key = `question-import-hide-bulk:${jobId}`;
  const [hidden, setHidden] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    try {
      setHidden(sessionStorage.getItem(key) === "true");
    } catch {
      setHidden(false);
    }
  }, [key]);
  function dismiss() {
    try {
      sessionStorage.setItem(key, "true");
    } catch {
      /* Keep this view closed. */
    }
    setHidden(true);
  }
  async function confirm() {
    if (busy || disabled) return;
    setBusy(true);
    try {
      const result = await importMutate<{
        updated: number;
        skipped: unknown[];
      }>(`${importPath}/${jobId}/items/bulk-review`, "post", {
        action: "APPROVE",
        filter: "CLEAN",
      });
      setOpen(false);
      await refresh();
      toast.success(
        `${result.updated}문제를 확인 완료로 옮겼어요.${result.skipped.length ? ` 확인이 더 필요한 문제 ${result.skipped.length}개가 남았어요.` : ""}`,
      );
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (hidden !== false || !count) return null;
  return (
    <section
      className={cn(
        importPanel,
        "flex flex-wrap items-center justify-between gap-3 p-4",
      )}
      aria-label="한 번에 확인"
    >
      <p className="flex items-start gap-2 text-sm">
        <CheckCheck
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-indigo-700 dark:text-indigo-300"
        />{" "}
        AI가 읽은 내용에 문제가 없어 보이는 {count.toLocaleString("ko-KR")}
        문제가 있어요.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          {count.toLocaleString("ko-KR")}문제 한 번에 확인 완료
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={dismiss}>
          하나씩 볼게요
        </Button>
      </div>
      {disabled && (
        <p className="text-xs text-muted-foreground">
          현재 문제의 수정이나 저장을 먼저 마쳐 주세요.
        </p>
      )}
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!busy) setOpen(value);
        }}
      >
        <DialogContent>
          <DialogTitle>{count}문제를 한 번에 확인 완료할까요?</DialogTitle>
          <DialogDescription>
            정답표와 정답이 일치하고, 비슷한 문제나 확인이 필요한 항목이 없는
            문제를 옮겨요. 등록하기 전에는 언제든 다시 확인할 수 있어요.
          </DialogDescription>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              취소
            </Button>
            <Button
              type="button"
              disabled={busy || disabled}
              onClick={() => void confirm()}
            >
              {busy ? "확인 중…" : "한 번에 확인 완료"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
