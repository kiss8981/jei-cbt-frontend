"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { GetExamAdminDto } from "@/lib/http/apis/dtos/admin/exam/get-exam.admin.dto";
import {
  AdminTable,
  VisibleBadge,
  adminCellClass,
  adminRowClass,
  type AdminColumn,
} from "@/app/admin/_components/AdminTable";
import { ExamUpdateModal } from "./ExamUpdateModal";

interface ExamsTableProps {
  items: GetExamAdminDto[];
  isLoading?: boolean;
}

const COLUMNS: readonly AdminColumn[] = [
  { key: "id", header: "번호", className: "w-20" },
  { key: "type", header: "시험 유형", className: "w-44" },
  { key: "title", header: "시험 제목" },
  { key: "visible", header: "학생 화면", className: "w-28" },
  { key: "manage", header: "관리", className: "w-28" },
];

function ExamTableRow({ item }: { item: GetExamAdminDto }) {
  const [openModal, setOpenModal] = useState(false);

  return (
    <>
      <ExamUpdateModal
        open={openModal}
        onOpenChange={setOpenModal}
        exam={item}
      />
      <TableRow className={adminRowClass}>
        <TableCell className={adminCellClass(0)}>{item.id}</TableCell>
        <TableCell className={adminCellClass(1)}>{item.type}</TableCell>
        <TableCell className={adminCellClass(2, "whitespace-normal")}>
          {item.title}
        </TableCell>
        <TableCell className={adminCellClass(3)}>
          <VisibleBadge visible={item.isDisplayed} />
        </TableCell>
        <TableCell className={adminCellClass(4)}>
          <Button
            variant="outline"
            size="sm"
            aria-label={`${item.title} 고치기`}
            onClick={() => setOpenModal(true)}
          >
            고치기
          </Button>
        </TableCell>
      </TableRow>
    </>
  );
}

export function ExamsTable({ items, isLoading = false }: ExamsTableProps) {
  return (
    <AdminTable
      columns={COLUMNS}
      isLoading={isLoading}
      isEmpty={!items.length}
      emptyText="일치하는 시험이 없어요."
    >
      {items.map(item => (
        <ExamTableRow key={item.id} item={item} />
      ))}
    </AdminTable>
  );
}
