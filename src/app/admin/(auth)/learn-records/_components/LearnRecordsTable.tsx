import { TableCell, TableRow } from "@/components/ui/table";
import { GetQuestionSessionListAdminDto } from "@/lib/http/apis/dtos/admin/question/get-question-session-list.admin.dto";
import { SessionType } from "@/lib/http/apis/dtos/common/session-type.enum";
import { formatHMS } from "@/utils/formatHMS";
import {
  AdminTable,
  adminCellClass,
  adminRowClass,
  type AdminColumn,
} from "@/app/admin/_components/AdminTable";

interface QuestionSessionsTableProps {
  items: GetQuestionSessionListAdminDto[];
  isLoading?: boolean;
}

const COLUMNS: readonly AdminColumn[] = [
  { key: "id", header: "번호", className: "w-20" },
  { key: "name", header: "이름" },
  { key: "type", header: "학습 방법", className: "w-32" },
  { key: "elapsed", header: "이번 학습 시간", className: "w-40" },
  { key: "elapsed7d", header: "최근 7일 학습 시간", className: "w-40" },
  { key: "elapsedTotal", header: "전체 학습 시간", className: "w-40" },
];

const sessionTypeText = (type: SessionType) => {
  switch (type) {
    case SessionType.ALL:
      return "전체";
    case SessionType.MOCK:
      return "모의고사";
    case SessionType.UNIT:
      return "능력단위";
    default:
      return "-";
  }
};

const seconds = (ms: number) => formatHMS(Math.round(ms / 1000));

export function LearnRecordsTable({
  items,
  isLoading = false,
}: QuestionSessionsTableProps) {
  return (
    <AdminTable
      columns={COLUMNS}
      isLoading={isLoading}
      isEmpty={!items?.length}
      emptyText="일치하는 학습 기록이 없어요."
    >
      {items?.map((item) => (
        <TableRow key={item.sessionId} className={adminRowClass}>
          <TableCell className={adminCellClass(0)}>{item.sessionId}</TableCell>
          <TableCell className={adminCellClass(1)}>{item.userName}</TableCell>
          <TableCell className={adminCellClass(2)}>
            {sessionTypeText(item.sessionType)}
          </TableCell>
          <TableCell className={adminCellClass(3, "tabular-nums")}>
            {seconds(item.elapsedMs)}
          </TableCell>
          <TableCell className={adminCellClass(4, "tabular-nums")}>
            {seconds(item.elapsedMs7d)}
          </TableCell>
          <TableCell className={adminCellClass(5, "tabular-nums")}>
            {seconds(item.elapsedMsTotal)}
          </TableCell>
        </TableRow>
      ))}
    </AdminTable>
  );
}
