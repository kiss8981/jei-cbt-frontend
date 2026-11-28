import type { MouseEventHandler, ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * 관리자 화면 공통 틀. 모든 화면이 같은 순서와 모양을 쓴다.
 *
 *   제목(왼쪽 메뉴 이름과 같게) + 한 줄 설명, 오른쪽에 주 버튼
 *   → 검색 칸 → 개수 줄(검색 조건 지우기) → 표 → 쪽 넘김
 *
 * - 색이 채워진 버튼(주 버튼)은 한 화면에 하나만 둔다. 나머지는 테두리 버튼.
 * - 상세·등록 화면은 제목 위에 "← ○○ 목록"으로 돌아가는 길을 둔다.
 * - 문구는 "~해요" 말투로 쓰고, ID 같은 개발 용어는 쓰지 않는다.
 */
export function AdminPage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[90rem] min-w-0 flex-col gap-6 px-2 py-2 sm:px-4 lg:px-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface AdminBackLink {
  href: string;
  label: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

/** 상세·등록 화면 맨 위의 "← ○○ 목록". */
export function AdminBack({ href, label, onClick }: AdminBackLink) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="inline-flex min-h-9 w-fit items-center gap-2 rounded-md text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {label}
    </Link>
  );
}

export function AdminPageHeader({
  title,
  description,
  back,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: AdminBackLink;
  /** 오른쪽 버튼들. 주 버튼은 하나만. */
  children?: ReactNode;
}) {
  return (
    <header className="grid min-w-0 gap-3">
      {back && <AdminBack {...back} />}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="[overflow-wrap:anywhere] text-2xl leading-tight font-bold tracking-tight">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 max-w-[90ch] [overflow-wrap:anywhere] text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {children && (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {children}
          </div>
        )}
      </div>
    </header>
  );
}

/** 표 바로 위의 개수 줄. 검색 조건이 걸려 있을 때만 지우기 버튼을 보여 준다. */
export function AdminListSummary({
  text,
  onReset,
}: {
  text: ReactNode;
  onReset?: () => void;
}) {
  return (
    <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p role="status" className="text-sm font-medium">
        {text}
      </p>
      {onReset && (
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          <RotateCcw aria-hidden="true" />
          검색 조건 지우기
        </Button>
      )}
    </div>
  );
}

/** 개수 줄에 쓰는 문구: "시험 3개", "회원 12명"처럼 무엇이 몇 개인지 말한다. */
export function listCountText({
  isLoading,
  error,
  totalCount,
  label,
  counter = "개",
}: {
  isLoading: boolean;
  error?: unknown;
  totalCount: number;
  label: string;
  counter?: string;
}) {
  if (isLoading) return "불러오는 중이에요…";
  if (error) return "목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.";
  return `${label} ${totalCount.toLocaleString("ko-KR")}${counter}`;
}

/** 개수 줄과 표를 한 덩어리로 묶는다(둘 사이는 좁게). */
export function AdminListBody({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-3">{children}</div>;
}
