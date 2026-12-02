import { useState } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { GetUnitAdminDto } from "@/lib/http/apis/dtos/admin/question/get-unit.admin.dto";
import { useUnitUpdate } from "@/app/admin/_hooks/apis/useUnits";
import { Button } from "@/components/ui/button";
import {
  AdminTable,
  VisibleBadge,
  adminCellClass,
  adminRowClass,
  type AdminColumn,
} from "@/app/admin/_components/AdminTable";
import { UnitUpdateModal } from "./UnitUpdateModal";
import { UnitDeleteDialog } from "./UnitDeleteDialog";
import { EXAM_ENABLED } from "@/utils/features";

interface UnitTableProps {
  items: GetUnitAdminDto[];
  isLoading?: boolean;
}

// 시험 기능을 끈 환경에서는 "시험" 칸을 뺀다.
const COLUMNS: readonly AdminColumn[] = [
  { key: "id", header: "번호", className: "w-20" },
  { key: "name", header: "능력단위" },
  ...(EXAM_ENABLED ? [{ key: "exams", header: "시험" }] : []),
  { key: "count", header: "문제 수", className: "w-24" },
  { key: "visible", header: "학생 화면", className: "w-28" },
  { key: "manage", header: "관리", className: "w-40" },
];
/** "시험" 칸 다음 칸이 몇 번째인지(줄무늬 색을 칸 순서로 정한다). */
const AFTER_EXAMS = EXAM_ENABLED ? 3 : 2;

function UnitTableRow({ item }: { item: GetUnitAdminDto }) {
  const [openModal, setOpenModal] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const { handleUpdate, updatedUnit, setUpdatedUnit, isLoading } =
    useUnitUpdate(item);

  return (
    <>
      <UnitUpdateModal
        open={openModal}
        onOpenChange={setOpenModal}
        unit={updatedUnit}
        onChangeUnit={setUpdatedUnit}
        onSubmit={async () => {
          const data = await handleUpdate();
          if (data) setOpenModal(false);
        }}
        isLoading={isLoading}
      />

      <UnitDeleteDialog
        open={openDeleteDialog}
        onOpenChange={setOpenDeleteDialog}
        unit={item}
      />

      <TableRow className={adminRowClass}>
        <TableCell className={adminCellClass(0)}>{item.id}</TableCell>
        <TableCell className={adminCellClass(1, "whitespace-normal")}>
          {item.name}
        </TableCell>
        {EXAM_ENABLED && (
          <TableCell className={adminCellClass(2, "whitespace-normal")}>
            {item.exams.length > 0
              ? item.exams
                  .map((exam) => `${exam.title} (${exam.type})`)
                  .join(", ")
              : "-"}
          </TableCell>
        )}
        <TableCell className={adminCellClass(AFTER_EXAMS, "tabular-nums")}>
          {(item.questionCount ?? 0).toLocaleString("ko-KR")}개
        </TableCell>
        <TableCell className={adminCellClass(AFTER_EXAMS + 1)}>
          <VisibleBadge visible={item.isDisplayed} />
        </TableCell>
        <TableCell className={adminCellClass(AFTER_EXAMS + 2)}>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              aria-label={`${item.name} 고치기`}
              onClick={() => setOpenModal(true)}
            >
              고치기
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              aria-label={`${item.name} 삭제`}
              onClick={() => setOpenDeleteDialog(true)}
            >
              삭제
            </Button>
          </div>
        </TableCell>
      </TableRow>
    </>
  );
}

export function UnitsTable({ items, isLoading = false }: UnitTableProps) {
  return (
    <AdminTable
      columns={COLUMNS}
      isLoading={isLoading}
      isEmpty={!items?.length}
      emptyText="일치하는 능력단위가 없어요."
    >
      {items?.map((item) => (
        <UnitTableRow key={item.id} item={item} />
      ))}
    </AdminTable>
  );
}
