"use client";

import { useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterField } from "@/components/ui/filterField";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  deleteAdminNotice,
  useAdminNotices,
} from "@/app/admin/_hooks/apis/useNotices";
import {
  AdminListBody,
  AdminListSummary,
  AdminPageHeader,
  listCountText,
} from "@/app/admin/_components/AdminPage";
import {
  AdminTable,
  VisibleBadge,
  adminCellClass,
  adminRowClass,
  type AdminColumn,
} from "@/app/admin/_components/AdminTable";
import { useAdminConfirm } from "@/app/admin/_components/useAdminConfirm";

const PAGE_SIZE = 20;

const COLUMNS: readonly AdminColumn[] = [
  { key: "id", header: "번호", className: "w-20" },
  { key: "title", header: "제목" },
  { key: "visible", header: "학생 화면", className: "w-28" },
  { key: "attachments", header: "첨부", className: "w-24" },
  { key: "createdAt", header: "등록일", className: "w-44" },
  { key: "manage", header: "관리", className: "w-40" },
];

type Published = "ALL" | "true" | "false";

export function Notices() {
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [published, setPublished] = useState<Published>("ALL");
  const { notices, totalCount, isLoading, error, mutate } = useAdminNotices({
    page,
    limit: PAGE_SIZE,
    keyword: keyword.trim(),
    isPublished: published === "ALL" ? undefined : published === "true",
  });
  const { confirm, dialog } = useAdminConfirm();
  const hasFilter = Boolean(keyword.trim()) || published !== "ALL";

  const remove = async (id: number, title: string) => {
    const accepted = await confirm({
      title: "이 게시글을 삭제할까요?",
      detail: `‘${title}’ 글이 학생 게시판에서도 사라져요.`,
      action: "삭제",
      destructive: true,
    });
    if (!accepted) return;
    try {
      await deleteAdminNotice(id);
      toast.success("게시글을 삭제했어요.");
      void mutate();
    } catch {
      toast.error("게시글을 삭제하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="게시판 관리"
        description="학생 게시판에 올릴 글을 쓰고 고쳐요."
      >
        <Button asChild>
          <Link href="/admin/notices/create">
            <Plus aria-hidden="true" />
            게시글 쓰기
          </Link>
        </Button>
      </AdminPageHeader>

      <Card className="m-0 p-0">
        <Table className="overflow-hidden rounded-xl">
          <TableBody>
            <TableRow>
              <FilterField label="검색">
                <Input
                  type="text"
                  placeholder="게시글 제목"
                  className="border-0 shadow-none hover:bg-accent"
                  value={keyword}
                  onChange={event => {
                    setPage(1);
                    setKeyword(event.target.value);
                  }}
                />
              </FilterField>
              <FilterField label="학생 화면" isLast>
                <Select
                  value={published}
                  onValueChange={value => {
                    setPage(1);
                    setPublished(value as Published);
                  }}
                >
                  <SelectTrigger className="w-full border-0 shadow-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">전체</SelectItem>
                    <SelectItem value="true">보임</SelectItem>
                    <SelectItem value="false">숨김</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            </TableRow>
          </TableBody>
        </Table>
      </Card>

      <AdminListBody>
        <AdminListSummary
          text={listCountText({
            isLoading,
            error,
            totalCount,
            label: "게시글",
          })}
          onReset={
            hasFilter
              ? () => {
                  setPage(1);
                  setKeyword("");
                  setPublished("ALL");
                }
              : undefined
          }
        />
        <AdminTable
          columns={COLUMNS}
          isLoading={isLoading}
          isEmpty={notices.length === 0}
          emptyText={
            hasFilter ? "일치하는 게시글이 없어요." : "아직 쓴 게시글이 없어요."
          }
        >
          {notices.map(notice => (
            <TableRow key={notice.id} className={adminRowClass}>
              <TableCell className={adminCellClass(0)}>{notice.id}</TableCell>
              <TableCell
                className={adminCellClass(1, "font-medium whitespace-normal")}
              >
                {notice.title}
              </TableCell>
              <TableCell className={adminCellClass(2)}>
                <VisibleBadge visible={notice.isPublished} />
              </TableCell>
              <TableCell className={adminCellClass(3, "tabular-nums")}>
                {notice.attachmentCount}개
              </TableCell>
              <TableCell className={adminCellClass(4, "tabular-nums")}>
                {dayjs(notice.createdAt).format("YYYY-MM-DD HH:mm")}
              </TableCell>
              <TableCell className={adminCellClass(5)}>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      href={`/admin/notices/${notice.id}`}
                      aria-label={`${notice.title} 고치기`}
                    >
                      고치기
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    aria-label={`${notice.title} 삭제`}
                    onClick={() => void remove(notice.id, notice.title)}
                  >
                    삭제
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </AdminTable>
      </AdminListBody>

      <Pagination
        totalCount={totalCount}
        isLoading={isLoading}
        showPageSizeSelector={false}
        useStore={() => ({
          page,
          pageSize: PAGE_SIZE,
          setPage,
          setPageSize: () => undefined,
        })}
      />
      {dialog}
    </>
  );
}
