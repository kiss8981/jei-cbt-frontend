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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useCreateExam } from "@/app/admin/_hooks/apis/useExams";
import { EXAM_TYPE_OPTIONS } from "./constants";

export function ExamCreateModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const { handleCreate, isLoading } = useCreateExam();
  const [type, setType] = useState("EXTERNAL_EVALUATION");
  const [title, setTitle] = useState("");
  const [isDisplayed, setIsDisplayed] = useState(true);

  const submit = async () => {
    const result = await handleCreate({
      type,
      title: title.trim(),
      isDisplayed,
    });

    if (result) {
      setType("EXTERNAL_EVALUATION");
      setTitle("");
      setIsDisplayed(true);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>시험 등록</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="exam-create-type">시험 유형</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="exam-create-type" className="w-full">
                <SelectValue placeholder="시험 유형 선택" />
              </SelectTrigger>
              <SelectContent>
                {EXAM_TYPE_OPTIONS.filter(
                  option => option.value !== "ALL"
                ).map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="exam-create-title">시험 제목</Label>
            <Input
              id="exam-create-title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="예: 전기기능사 필기"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="exam-create-visible">학생 화면</Label>
            <Select
              value={isDisplayed ? "ACTIVE" : "INACTIVE"}
              onValueChange={value => setIsDisplayed(value === "ACTIVE")}
            >
              <SelectTrigger id="exam-create-visible" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">보임 (학생이 고를 수 있어요)</SelectItem>
                <SelectItem value="INACTIVE">숨김 (학생에게 안 보여요)</SelectItem>
              </SelectContent>
            </Select>
          </div>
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
            disabled={isLoading || !title.trim()}
          >
            {isLoading ? <Spinner /> : "등록"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
