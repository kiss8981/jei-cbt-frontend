"use client";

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
import { GetExamAdminDto } from "@/lib/http/apis/dtos/admin/exam/get-exam.admin.dto";
import { useUpdateExam } from "@/app/admin/_hooks/apis/useExams";
import { EXAM_TYPE_OPTIONS } from "./constants";

export function ExamUpdateModal({
  open,
  onOpenChange,
  exam,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  exam: GetExamAdminDto;
}) {
  const { updatedExam, setUpdatedExam, handleUpdate, isLoading } =
    useUpdateExam(exam);

  const submit = async () => {
    const result = await handleUpdate({
      type: updatedExam.typeValue,
      title: updatedExam.title.trim(),
      isDisplayed: updatedExam.isDisplayed,
    });

    if (result) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>시험 고치기</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor={`exam-${exam.id}-type`}>시험 유형</Label>
            <Select
              value={updatedExam.typeValue}
              onValueChange={value =>
                setUpdatedExam(prev => ({
                  ...prev,
                  typeValue: value,
                  type:
                    EXAM_TYPE_OPTIONS.find(option => option.value === value)
                      ?.label ?? prev.type,
                }))
              }
            >
              <SelectTrigger id={`exam-${exam.id}-type`} className="w-full">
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
            <Label htmlFor={`exam-${exam.id}-title`}>시험 제목</Label>
            <Input
              id={`exam-${exam.id}-title`}
              value={updatedExam.title}
              onChange={e =>
                setUpdatedExam(prev => ({
                  ...prev,
                  title: e.target.value,
                }))
              }
              placeholder="예: 전기기능사 필기"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={`exam-${exam.id}-visible`}>학생 화면</Label>
            <Select
              value={updatedExam.isDisplayed ? "ACTIVE" : "INACTIVE"}
              onValueChange={value =>
                setUpdatedExam(prev => ({
                  ...prev,
                  isDisplayed: value === "ACTIVE",
                }))
              }
            >
              <SelectTrigger id={`exam-${exam.id}-visible`} className="w-full">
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
            disabled={isLoading || !updatedExam.title.trim()}
          >
            {isLoading ? <Spinner /> : "저장"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
