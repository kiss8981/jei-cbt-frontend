"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";

interface PaginationStore {
  page: number;
  pageSize: number;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
}

interface PaginationProps {
  totalCount: number;
  isLoading?: boolean;
  pageSizeOptions?: number[];
  showPageSizeSelector?: boolean;
  useStore: () => PaginationStore;
}

/** 목록 아래의 쪽 넘김. 관리자 목록이 모두 이 모양을 쓴다. */
export function Pagination({
  totalCount,
  isLoading = false,
  pageSizeOptions = [5, 10, 20, 50],
  showPageSizeSelector = true,
  useStore,
}: PaginationProps) {
  const { page, pageSize, setPage, setPageSize } = useStore();

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const canPreviousPage = page > 1;
  const canNextPage = page < totalPages;

  const handleFirstPage = () => setPage(1);
  const handlePreviousPage = () => canPreviousPage && setPage(page - 1);
  const handleNextPage = () => canNextPage && setPage(page + 1);
  const handleLastPage = () => setPage(totalPages);

  if (totalCount === 0) return null;

  return (
    <nav
      aria-label="쪽 넘기기"
      // 가운데 "페이지 1 / 3"이 늘 한가운데 오도록 세 칸으로 나눈다.
      className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-4 py-2"
    >
      {showPageSizeSelector ? (
        <div className="invisible flex items-center gap-2 lg:visible">
          <Label className="text-sm font-medium">한 화면에</Label>
          <Select
            value={`${pageSize}`}
            onValueChange={value => {
              const size = Number(value);
              if (Number.isFinite(size)) {
                setPageSize(size);
                setPage(1);
              }
            }}
            disabled={isLoading}
          >
            <SelectTrigger className="w-28" aria-label="한 화면에 볼 개수">
              <SelectValue placeholder={`${pageSize}개씩`} />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizeOptions.map(size => (
                <SelectItem key={size} value={`${size}`}>
                  {size}개씩
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <span aria-hidden="true" />
      )}

      <p className="w-fit text-sm font-medium tabular-nums">
        페이지 {page} / {totalPages}
      </p>

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="outline"
          className="hidden size-9 p-0 lg:flex"
          onClick={handleFirstPage}
          disabled={!canPreviousPage || isLoading}
          title="첫 페이지로"
        >
          <span className="sr-only">첫 페이지로</span>
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          className="size-9 p-0"
          onClick={handlePreviousPage}
          disabled={!canPreviousPage || isLoading}
          title="이전 페이지로"
        >
          <span className="sr-only">이전 페이지로</span>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          className="size-9 p-0"
          onClick={handleNextPage}
          disabled={!canNextPage || isLoading}
          title="다음 페이지로"
        >
          <span className="sr-only">다음 페이지로</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          className="hidden size-9 p-0 lg:flex"
          onClick={handleLastPage}
          disabled={!canNextPage || isLoading}
          title="마지막 페이지로"
        >
          <span className="sr-only">마지막 페이지로</span>
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
