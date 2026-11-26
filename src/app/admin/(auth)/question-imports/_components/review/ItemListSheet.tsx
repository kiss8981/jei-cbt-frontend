import { useDeferredValue, useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { importGet, importPath } from "@/lib/http/apis/admin/question-import";
import type {
  ReviewBucket,
  ReviewList,
} from "@/lib/http/apis/dtos/admin/question-import/review";
import { cn } from "@/lib/utils";
import { UnsupportedTable } from "../UnsupportedTable";
import { bucketLabels, reviewLabels, unsupportedLabel } from "./review-labels";

const pageSize = 30;
export function ItemListSheet({
  jobId,
  bucket,
  open,
  onClose,
  itemId,
  onPick,
}: {
  jobId: number;
  bucket: ReviewBucket;
  open: boolean;
  onClose: () => void;
  itemId: number | null;
  onPick: (id: number) => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const search = useDeferredValue(keyword);
  const params = new URLSearchParams({
    bucket,
    page: String(page),
    limit: String(pageSize),
    keyword: search,
  });
  const list = useSWR<ReviewList>(
    open ? `${importPath}/${jobId}/items?${params}` : null,
    importGet,
  );
  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>문제 목록</SheetTitle>
          <SheetDescription>
            {bucketLabels[bucket]} 묶음에서 번호나 문제 글을 검색하세요.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-5">
          <Input
            type="search"
            aria-label="문제 검색"
            placeholder="번호 또는 문제 글"
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setPage(1);
            }}
          />
          {list.error && (
            <p role="alert" className="text-sm text-destructive">
              목록을 불러오지 못했어요.{" "}
              <Button
                variant="link"
                size="sm"
                onClick={() => void list.mutate()}
              >
                다시 불러오기
              </Button>
            </p>
          )}
          {list.isLoading && (
            <p role="status" className="text-sm text-muted-foreground">
              문제 목록을 불러오는 중이에요.
            </p>
          )}
          {list.data && !list.data.items.length && (
            <p className="text-sm text-muted-foreground">
              표시할 문제가 없어요.
            </p>
          )}
          <ul className="space-y-2">
            {list.data?.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={cn(
                    "w-full rounded-lg border p-3 text-start text-sm focus-visible:outline-indigo-600",
                    item.id === itemId && "border-indigo-700",
                  )}
                  aria-current={item.id === itemId ? "true" : undefined}
                  onClick={() => onPick(item.id)}
                >
                  <span className="block text-xs text-muted-foreground">
                    {item.sectionLabel} ·{" "}
                    {item.reviewStatus === "APPROVED"
                      ? "등록 대기"
                      : reviewLabels[item.reviewStatus]}
                  </span>
                  <span className="mt-1 block break-words">
                    {item.sourceNumber}번 · {item.title}
                  </span>
                  {item.support === "UNSUPPORTED" && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {unsupportedLabel(item.unsupportedReason)}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {list.data && list.data.totalCount > pageSize && (
            <nav
              className="flex justify-between gap-2"
              aria-label="문제 목록 페이지"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                이전
              </Button>
              <span className="text-sm tabular-nums">
                {page} / {Math.ceil(list.data.totalCount / pageSize)}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page * pageSize >= list.data.totalCount}
                onClick={() => setPage(page + 1)}
              >
                다음
              </Button>
            </nav>
          )}
          {bucket === "skipped" && (
            <details className="rounded-lg border p-3">
              <summary className="cursor-pointer text-sm font-semibold">
                등록할 수 없는 문제 목록 내보내기
              </summary>
              <div className="mt-3">
                <UnsupportedTable jobId={jobId} onSelect={onPick} />
              </div>
            </details>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
