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

export function useImportConfirm() {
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
