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
  { key: "score", header: "모의고사 점수", className: "w-56" },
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

/**
 * 모의고사 점수. 학생 결과 화면과 같은 기준으로, 전체 문제 수를 100점으로 놓고 맞은 만큼 점수를 준다
 * (안 푼 문제는 틀린 것으로 친다). 모의고사가 아니면 "-"만 보여 준다.
 */
function MockScore({ item }: { item: GetQuestionSessionListAdminDto }) {
  const { totalQuestions, correctAnswers, answeredQuestions } = item;
  if (!totalQuestions || correctAnswers == null) return <>-</>;

  const unanswered = totalQuestions - (answeredQuestions ?? totalQuestions);
  return (
    <div className="leading-tight">
      <div className="font-semibold tabular-nums">
        {Math.round((correctAnswers / totalQuestions) * 100)}점
      </div>
      <div className="text-xs text-muted-foreground tabular-nums">
        {totalQuestions}문제 중 {correctAnswers}개 맞음
        {unanswered > 0 && ` · ${unanswered}문제 안 풂`}
      </div>
    </div>
  );
}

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
          <TableCell className={adminCellClass(3)}>
            <MockScore item={item} />
          </TableCell>
          <TableCell className={adminCellClass(4, "tabular-nums")}>
            {seconds(item.elapsedMs)}
          </TableCell>
          <TableCell className={adminCellClass(5, "tabular-nums")}>
            {seconds(item.elapsedMs7d)}
          </TableCell>
          <TableCell className={adminCellClass(6, "tabular-nums")}>
            {seconds(item.elapsedMsTotal)}
          </TableCell>
        </TableRow>
      ))}
    </AdminTable>
  );
}
