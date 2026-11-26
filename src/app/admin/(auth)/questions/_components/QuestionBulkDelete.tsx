"use client";

import { useRef, useState } from "react";
import { mutate } from "swr";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { adminHttp, BaseResponse } from "@/lib/http/admin-http";
import { questionExcelError } from "@/lib/http/apis/admin/question-excel";
import { GetQuestionListAdminDto } from "@/lib/http/apis/dtos/admin/question/get-question-list.admin.dto";

/**
 * 고른 문제가 있을 때만 보이는 선택 막대. 화면의 강조 버튼(개별 등록)은 하나만 두려고
 * 삭제 버튼은 테두리 버튼으로 두고, 빨간 강조는 확인 창 안의 마지막 삭제 버튼에만 쓴다.
 */
export function QuestionBulkDelete({ selected, onDeleted, onClear }: {
  selected: GetQuestionListAdminDto[]; onDeleted: () => void; onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const remove = async () => {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError("");
    try {
      const response = await adminHttp.delete<BaseResponse<{ deletedCount: number; alreadyDeletedCount: number }>>("/admin/questions/bulk", { data: { questionIds: selected.map(question => Number(question.id)) } });
      if (response.data.code !== 200) throw new Error(response.data.message);
      setMessage(`${response.data.data.deletedCount}개 문제를 삭제했어요.`);
      setOpen(false); onDeleted();
      void mutate(key => typeof key === "string" && (key.startsWith("/admin/questions") || key.startsWith("/admin/units")));
    } catch (caught) { setError(await questionExcelError(caught)); }
    finally { pending.current = false; setBusy(false); }
  };
  return <>
    {(selected.length > 0 || message) && <div className="mb-3 flex flex-wrap items-center gap-2">
      {selected.length > 0 && <>
        <span className="text-sm">{selected.length}개 골랐어요 (한 번에 500개까지)</span>
        <Button variant="outline" className="text-destructive hover:text-destructive" disabled={busy} onClick={() => { setError(""); setMessage(""); setOpen(true); }}>고른 문제 삭제</Button>
        <Button variant="ghost" disabled={busy} onClick={onClear}>고르기 취소</Button>
      </>}
      {message && <span role="status" className="text-sm text-muted-foreground">{message}</span>}
    </div>}
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
      <DialogContent showCloseButton={!busy}>
        <DialogHeader><DialogTitle>고른 문제 {selected.length}개를 삭제할까요?</DialogTitle><DialogDescription>삭제한 문제는 관리 목록과 시험 출제에서 빠져요. 학생들이 이미 푼 기록과 채점 결과는 그대로 남아요.</DialogDescription></DialogHeader>
        <ul className="max-h-64 overflow-y-auto space-y-2 text-sm">{selected.map(question => <li key={question.id}>{question.title}<span className="block text-muted-foreground">{question.unitName}</span></li>)}</ul>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>취소</Button><Button variant="destructive" disabled={busy} onClick={remove}>{busy ? "삭제하는 중…" : `${selected.length}개 삭제`}</Button></div>
      </DialogContent>
    </Dialog>
  </>;
}
