import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import type {
  QuestionListRow,
  QuestionListRowQuestion,
} from "@/lib/http/apis/dtos/admin/question/get-question-list.admin.dto";
import dayjs from "dayjs";
import { typeText } from "@/lib/http/apis/dtos/common/question-type.enum";
import { cn } from "@/lib/utils";
import { setDisplayName } from "@/utils/set-heading";

interface QuestionTableProps {
  rows: QuestionListRow[];
  isLoading?: boolean;
  selectedIds: ReadonlySet<string>;
  onToggle: (item: QuestionListRowQuestion) => void;
  onToggleMany: (items: QuestionListRowQuestion[], select: boolean) => void;
}

/**
 * 머리글·본문·로딩 뼈대가 이 열 정의 하나를 함께 쓴다.
 * 색(tone)은 다른 관리자 표(능력단위·회원)처럼 첫 데이터 열부터 하나 건너 하나씩 칠한다.
 * 출처 열은 넓은 화면에서만 보이고 좁은 화면에서는 문제 이름 아래로 옮긴다.
 * 출처 열이 숨으면 등록일 열이 색을 이어받아 번갈아 칠하기가 유지된다.
 */
const COLUMNS = [
  { key: "select", header: "", width: "w-10", tone: "" },
  { key: "id", header: "No", width: "w-16", tone: "bg-accent" },
  { key: "type", header: "유형", width: "w-24", tone: "" },
  { key: "title", header: "문제 이름", width: "", tone: "bg-accent" },
  { key: "unit", header: "능력단위", width: "w-32", tone: "" },
  { key: "source", header: "출처", width: "hidden w-48 xl:table-cell", tone: "bg-accent" },
  { key: "createdAt", header: "등록일", width: "w-36", tone: "bg-accent xl:bg-transparent" },
] as const;

type ColumnKey = (typeof COLUMNS)[number]["key"];
const column = (key: ColumnKey) => COLUMNS.find((entry) => entry.key === key)!;
const cellClass = (key: ColumnKey, extra?: string) =>
  cn("align-top", column(key).width, column(key).tone, extra);

function SelectBox({
  checked,
  indeterminate = false,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <input
      type="checkbox"
      className="size-4"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      ref={(element) => {
        if (element) element.indeterminate = indeterminate && !checked;
      }}
      onChange={onChange}
    />
  );
}

function selectionState(items: QuestionListRowQuestion[], selectedIds: ReadonlySet<string>) {
  const count = items.filter((item) => selectedIds.has(String(item.id))).length;
  return { all: items.length > 0 && count === items.length, some: count > 0 };
}

function SourceText({ item }: { item: QuestionListRowQuestion }) {
  if (!item.sourceLabel) return null;
  return (
    <>
      {item.sourceLabel}
      {item.sourceNumber && ` · ${item.sourceNumber}번`}
    </>
  );
}

const formatDate = (value: Date | string) => dayjs(value).format("YYYY-MM-DD HH:mm");

function LoadingTableBody() {
  return (
    <TableBody>
      {Array.from({ length: 5 }, (_, index) => (
        <TableRow key={index} className="h-20">
          {COLUMNS.map((entry) => (
            <TableCell key={entry.key} className={cellClass(entry.key)}>
              <Skeleton className={entry.key === "select" ? "h-4 w-4" : "h-4 w-20"} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  );
}

function EmptyTableBody() {
  return (
    <TableBody>
      <TableRow>
        <TableCell colSpan={COLUMNS.length} className="py-8 text-center text-muted-foreground">
          일치하는 문제가 없어요.
        </TableCell>
      </TableRow>
    </TableBody>
  );
}

function QuestionRow({
  item,
  selected,
  onToggle,
  member = false,
  showMatched = false,
}: {
  item: QuestionListRowQuestion;
  selected: boolean;
  onToggle: (item: QuestionListRowQuestion) => void;
  member?: boolean;
  showMatched?: boolean;
}) {
  return (
    <TableRow className={member ? "h-14" : "h-20"}>
      <TableCell className={cellClass("select")}>
        <SelectBox checked={selected} label={`${item.title} 선택`} onChange={() => onToggle(item)} />
      </TableCell>
      <TableCell className={cellClass("id")}>{item.id}</TableCell>
      <TableCell className={cellClass("type")}>{typeText(item.type)}</TableCell>
      <TableCell className={cellClass("title", member ? "pl-12" : undefined)}>
        <div className="flex flex-wrap items-baseline gap-x-2">
          {member && item.groupOrder != null && (
            <span className="text-muted-foreground tabular-nums">{item.groupOrder}.</span>
          )}
          <Link href={`/admin/questions/${item.id}`} className="text-blue-600 hover:underline">
            {item.title}
          </Link>
          {showMatched && item.matched && (
            <span className="rounded border border-blue-300 px-1.5 text-xs text-blue-700 dark:border-blue-700 dark:text-blue-300">
              찾은 문제
            </span>
          )}
        </div>
        {!member && item.sourceLabel && (
          <p className="mt-1 text-xs text-muted-foreground xl:hidden">
            <SourceText item={item} />
          </p>
        )}
      </TableCell>
      <TableCell className={cellClass("unit")}>{item.unitName}</TableCell>
      <TableCell className={cellClass("source", "text-sm")}>
        {member ? item.sourceNumber && `${item.sourceNumber}번` : <SourceText item={item} />}
      </TableCell>
      <TableCell className={cellClass("createdAt", "text-sm tabular-nums")}>
        {formatDate(item.createdAt)}
      </TableCell>
    </TableRow>
  );
}

type SetRow = QuestionListRow & { group: NonNullable<QuestionListRow["group"]> };

function SetRows({
  row,
  open,
  onOpenChange,
  selectedIds,
  onToggle,
  onToggleMany,
}: {
  row: SetRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: ReadonlySet<string>;
  onToggle: (item: QuestionListRowQuestion) => void;
  onToggleMany: (items: QuestionListRowQuestion[], select: boolean) => void;
}) {
  const { group, questions } = row;
  const first = questions[0];
  if (!first) return null;
  const state = selectionState(questions, selectedIds);
  const units = [...new Set(questions.map((item) => item.unitName))];
  const latest = questions.reduce(
    (value, item) => (dayjs(item.createdAt).isAfter(value) ? item.createdAt : value),
    first.createdAt
  );
  const showMatched = questions.some((item) => !item.matched);
  const name = setDisplayName(group.title, questions.length);
  return (
    <>
      <TableRow className="h-20">
        <TableCell className={cellClass("select")}>
          <SelectBox
            checked={state.all}
            indeterminate={state.some}
            label={`${name} 전체 선택`}
            onChange={() => onToggleMany(questions, !state.all)}
          />
        </TableCell>
        <TableCell className={cellClass("id")} />
        <TableCell className={cellClass("type")}>세트</TableCell>
        <TableCell className={cellClass("title")}>
          <div className="flex items-start gap-2">
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? `${name} 접기` : `${name} 펼치기`}
              onClick={() => onOpenChange(!open)}
              className="-ml-1 grid size-7 shrink-0 place-items-center rounded-md border border-transparent hover:border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ChevronRight
                aria-hidden="true"
                className={cn("size-4 motion-safe:transition-transform", open && "rotate-90")}
              />
            </button>
            <div className="min-w-0">
              <Link href={`/admin/questions/${first.id}`} className="font-medium text-blue-600 hover:underline">
                {name}
              </Link>
              {group.passagePreview && (
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{group.passagePreview}</p>
              )}
              {first.sourceLabel && (
                <p className="mt-1 text-xs text-muted-foreground xl:hidden">{first.sourceLabel}</p>
              )}
            </div>
          </div>
        </TableCell>
        <TableCell className={cellClass("unit")}>
          {units.length === 1 ? units[0] : "여러 능력단위"}
        </TableCell>
        <TableCell className={cellClass("source", "text-sm")}>{first.sourceLabel}</TableCell>
        <TableCell className={cellClass("createdAt", "text-sm tabular-nums")}>{formatDate(latest)}</TableCell>
      </TableRow>
      {open &&
        questions.map((item) => (
          <QuestionRow
            key={item.id}
            item={item}
            member
            showMatched={showMatched}
            selected={selectedIds.has(String(item.id))}
            onToggle={onToggle}
          />
        ))}
    </>
  );
}

export function QuestionsTable({
  rows,
  isLoading = false,
  selectedIds,
  onToggle,
  onToggleMany,
}: QuestionTableProps) {
  const [openSets, setOpenSets] = useState<ReadonlySet<string>>(new Set());
  const pageQuestions = rows.flatMap((row) => row.questions);
  const pageState = selectionState(pageQuestions, selectedIds);

  return (
    <Card className="m-0 p-0">
      <Table className="overflow-hidden rounded-xl">
        <TableHeader>
          <TableRow className="bg-neutral-300 dark:bg-neutral-600">
            {COLUMNS.map((entry) => (
              <TableHead key={entry.key} className={entry.width}>
                {entry.key === "select" ? (
                  <SelectBox
                    checked={pageState.all}
                    indeterminate={pageState.some}
                    disabled={isLoading || !pageQuestions.length}
                    label="이 페이지 문제 전체 선택"
                    onChange={() => onToggleMany(pageQuestions, !pageState.all)}
                  />
                ) : (
                  entry.header
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        {isLoading ? (
          <LoadingTableBody />
        ) : !rows.length ? (
          <EmptyTableBody />
        ) : (
          <TableBody>
            {rows.map((row) =>
              row.group ? (
                <SetRows
                  key={row.key}
                  row={row as SetRow}
                  open={openSets.has(row.key)}
                  onOpenChange={(open) =>
                    setOpenSets((current) => {
                      const next = new Set(current);
                      if (open) next.add(row.key);
                      else next.delete(row.key);
                      return next;
                    })
                  }
                  selectedIds={selectedIds}
                  onToggle={onToggle}
                  onToggleMany={onToggleMany}
                />
              ) : row.questions[0] ? (
                <QuestionRow
                  key={row.key}
                  item={row.questions[0]}
                  selected={selectedIds.has(String(row.questions[0].id))}
                  onToggle={onToggle}
                />
              ) : null
            )}
          </TableBody>
        )}
      </Table>
    </Card>
  );
}
