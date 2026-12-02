import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";

interface Confirmation {
  title: string;
  detail: string;
  action: string;
  destructive?: boolean;
}

/**
 * "정말 할까요?"를 묻는 확인 창. 관리자 화면은 브라우저 기본 확인 창 대신 이 창을 쓴다.
 * confirm()이 돌려주는 값으로 [취소]/[실행]을 구분하고, dialog를 화면 어딘가에 그려 둔다.
 */
export function useAdminConfirm() {
  const [request, setRequest] = useState<Confirmation | null>(null);
  const resolve = useRef<((value: boolean) => void) | null>(null);
  const confirm = useCallback(
    (options: Confirmation) =>
      new Promise<boolean>((finish) => {
        resolve.current?.(false);
        resolve.current = finish;
        setRequest(options);
      }),
    [],
  );
  const close = (accepted: boolean) => {
    resolve.current?.(accepted);
    resolve.current = null;
    setRequest(null);
  };
  useEffect(() => () => resolve.current?.(false), []);

  const dialog = (
    <Dialog
      open={!!request}
      onOpenChange={(open) => {
        if (!open) close(false);
      }}
    >
      {request && (
        <DialogContent>
          <DialogTitle>{request.title}</DialogTitle>
          <DialogDescription>{request.detail}</DialogDescription>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => close(false)}
            >
              취소
            </Button>
            <Button
              type="button"
              variant={request.destructive ? "destructive" : "default"}
              onClick={() => close(true)}
            >
              {request.action}
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
  return { confirm, dialog };
}
