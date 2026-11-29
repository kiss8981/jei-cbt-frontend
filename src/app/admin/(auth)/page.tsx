import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  AdminPage,
  AdminPageHeader,
} from "@/app/admin/_components/AdminPage";
import { EXAM_ENABLED } from "@/utils/features";
import { SidebarItems } from "../_common/sidebar";

/** 메뉴마다 무엇을 하는 곳인지 한 줄로 알려 준다(경로 기준). */
const descriptions: Record<string, string> = {
  "/admin/exams": "학생이 고르는 시험을 만들고 고쳐요.",
  "/admin/units": EXAM_ENABLED
    ? "문제를 담는 묶음(능력단위)을 만들고 시험에 묶어요."
    : "문제를 담는 묶음(능력단위)을 만들고 고쳐요.",
  "/admin/question-imports": "문제지 파일을 올리면 AI가 문제를 찾아 줘요.",
  "/admin/questions": "등록된 문제를 찾아보고, 새 문제를 등록해요.",
  "/admin/users": "가입한 학생을 이름이나 전화번호로 찾아봐요.",
  "/admin/learn-records": "학생이 언제, 얼마나 공부했는지 봐요.",
  "/admin/notices": "학생 게시판에 올릴 글을 쓰고 고쳐요.",
};

/** 로그인하면 처음 보는 화면. 왼쪽 메뉴와 같은 길을 큰 단추로 한 번 더 보여 준다. */
export default function AdminIndexPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="관리자 첫 화면"
        description="하려는 일을 골라 주세요. 왼쪽 메뉴에서도 똑같이 갈 수 있어요."
      />
      {Object.entries(SidebarItems).map(([group, items]) => (
        <section key={group} aria-label={group} className="grid gap-3">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {group}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Object.entries(items).map(([title, item]) => (
              <li key={item.path}>
                <Link
                  href={item.path}
                  className="flex h-full items-center gap-3 rounded-xl border p-4 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold">
                      {title}
                    </span>
                    {descriptions[item.path] && (
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {descriptions[item.path]}
                      </span>
                    )}
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </AdminPage>
  );
}
