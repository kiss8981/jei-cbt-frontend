"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useCreateUnit } from "@/app/admin/_hooks/apis/useUnits";
import { ExamMultiSelect } from "./ExamMultiSelect";
import { EXAM_ENABLED } from "@/utils/features";

export function UnitCreateModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const { handleCreate, isLoading } = useCreateUnit();
  const [name, setName] = useState("");
  const [examIds, setExamIds] = useState<string[]>([]);

  const submit = async () => {
    const result = await handleCreate({
      name: name.trim(),
      examIds: examIds.map(examId => Number(examId)),
    });

    if (result) {
      setName("");
      setExamIds([]);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>능력단위 등록</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="unit-create-name">능력단위 이름</Label>
            <Input
              id="unit-create-name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="예: 의사소통 국어"
            />
          </div>

          {EXAM_ENABLED && (
            <div className="grid gap-2">
              <Label>이 능력단위를 쓰는 시험</Label>
              <ExamMultiSelect
                initialValue={examIds}
                onExamChange={setExamIds}
              />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            취소
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={isLoading || !name.trim()}
          >
            {isLoading ? <Spinner /> : "등록"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
