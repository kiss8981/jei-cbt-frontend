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
import { GetUnitAdminDto } from "@/lib/http/apis/dtos/admin/question/get-unit.admin.dto";
import { ExamMultiSelect } from "./ExamMultiSelect";
import { EXAM_ENABLED } from "@/utils/features";

export function UnitUpdateModal({
  open,
  onOpenChange,
  unit,
  onChangeUnit,
  onSubmit,
  isLoading,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  unit: GetUnitAdminDto | null;
  onChangeUnit: React.Dispatch<React.SetStateAction<GetUnitAdminDto | null>>;
  onSubmit: () => void;
  isLoading: boolean;
}) {
  const fieldId = `unit-${unit?.id ?? "edit"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>능력단위 고치기</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor={`${fieldId}-name`}>능력단위 이름</Label>
            <Input
              id={`${fieldId}-name`}
              type="text"
              value={unit?.name ?? ""}
              onChange={(e) =>
                onChangeUnit((prev) =>
                  prev ? { ...prev, name: e.target.value } : prev
                )
              }
              placeholder="예: 의사소통 국어"
            />
          </div>

          {/* 시험 기능을 끈 환경에서는 입력을 숨기고, 이미 묶인 시험은 그대로 둔다. */}
          {EXAM_ENABLED && (
            <div className="grid gap-2">
              <Label>이 능력단위를 쓰는 시험</Label>
              <ExamMultiSelect
                initialValue={
                  unit?.examIds.map((examId) => examId.toString()) ?? []
                }
                selectedExams={unit?.exams ?? []}
                onExamChange={(examIds) =>
                  onChangeUnit((prev) =>
                    prev
                      ? {
                          ...prev,
                          examIds: examIds.map((examId) => Number(examId)),
                          exams: prev.exams.filter((exam) =>
                            examIds.includes(exam.id.toString())
                          ),
                        }
                      : prev
                  )
                }
              />
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor={`${fieldId}-visible`}>학생 화면</Label>
            <Select
              value={unit?.isDisplayed ? "ACTIVE" : "INACTIVE"}
              onValueChange={(value) =>
                onChangeUnit((prev) =>
                  prev ? { ...prev, isDisplayed: value === "ACTIVE" } : prev
                )
              }
            >
              <SelectTrigger id={`${fieldId}-visible`} className="w-full">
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
          <Button type="button" onClick={onSubmit} disabled={isLoading}>
            {isLoading ? <Spinner /> : "저장"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
