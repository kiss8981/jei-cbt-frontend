"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ChevronRight,
  FileSpreadsheet,
  PencilLine,
  ScanText,
  type LucideIcon,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const choiceClass =
  "flex w-full items-center gap-4 rounded-xl border p-4 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function Choice({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-lg border">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {children}
        </span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground"
      />
    </>
  );
}

/**
 * [문제 등록]을 누르면 뜨는 창. 등록하는 길 세 가지를 설명과 함께 보여 준다.
 * 목록 화면 위쪽에 버튼을 여러 개 늘어놓지 않으려고 하나로 모았다.
 */
export function QuestionRegisterDialog({
  open,
  onOpenChange,
  onExcel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExcel: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>문제를 어떻게 등록할까요?</DialogTitle>
          <DialogDescription>아래에서 하나를 골라 주세요.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Link href="/admin/questions/create" className={choiceClass}>
            <Choice icon={PencilLine} title="직접 입력하기">
              한 문제씩 내용을 써서 등록해요.
            </Choice>
          </Link>
          <Link href="/admin/question-imports/new" className={choiceClass}>
            <Choice icon={ScanText} title="문제지 파일 올리기">
              한글(HWPX)·PDF 문제지를 올리면 AI가 문제를 찾아 줘요.
            </Choice>
          </Link>
          <button type="button" onClick={onExcel} className={choiceClass}>
            <Choice icon={FileSpreadsheet} title="엑셀 파일 올리기">
              엑셀 양식에 적은 문제를 한꺼번에 등록해요.
            </Choice>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
