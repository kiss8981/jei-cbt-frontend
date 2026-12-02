import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface AdminColumn {
  key: string;
  header: ReactNode;
  /** 열 너비 등(예: "w-20"). */
  className?: string;
}

/** 관리자 표의 한 줄 높이. 모든 목록이 같은 높이를 쓴다. */
export const adminRowClass = "h-16";

/** 관리자 표 머리글 줄의 색. */
export const adminHeadRowClass = "bg-neutral-300 dark:bg-neutral-600";

/** 첫 열부터 하나 건너 하나씩 옅게 칠해 열을 구분한다. */
export const adminCellClass = (index: number, extra?: string) =>
  cn(index % 2 === 0 && "bg-accent", extra);

/**
 * 관리자 목록 표. 머리글·불러오는 중·빈 목록 모양을 모든 화면이 함께 쓴다.
 * children에는 TableRow들을 넣는다.
 */
export function AdminTable({
  columns,
  isLoading = false,
  isEmpty = false,
  emptyText,
  children,
}: {
  columns: readonly AdminColumn[];
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyText: string;
  children: ReactNode;
}) {
  return (
    <Card className="m-0 p-0">
      <Table className="overflow-hidden rounded-xl">
        <TableHeader>
          <TableRow className={adminHeadRowClass}>
            {columns.map((column) => (
              <TableHead key={column.key} className={column.className}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }, (_, row) => (
              <TableRow key={row} className={adminRowClass}>
                {columns.map((column, index) => (
                  <TableCell key={column.key} className={adminCellClass(index)}>
                    <Skeleton className="h-4 w-20 max-w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : isEmpty ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="py-10 text-center text-muted-foreground"
              >
                {emptyText}
              </TableCell>
            </TableRow>
          ) : (
            children
          )}
        </TableBody>
      </Table>
    </Card>
  );
}

/** 학생 화면에 보이는지 여부. 시험·능력단위·게시글이 같은 말을 쓴다. */
export function VisibleBadge({ visible }: { visible: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        visible
          ? "border-emerald-300 text-emerald-800 dark:border-emerald-700 dark:text-emerald-200"
          : "border-border text-muted-foreground",
      )}
    >
      {visible ? "보임" : "숨김"}
    </span>
  );
}
