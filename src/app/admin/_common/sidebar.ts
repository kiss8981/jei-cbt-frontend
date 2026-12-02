import { EXAM_ENABLED } from "@/utils/features";

export const SidebarItems = {
  "문제 관리": {
    // 시험 기능을 끈 환경에서는 메뉴에서도 뺀다.
    ...(EXAM_ENABLED
      ? {
          "시험 관리": {
            path: "/admin/exams",
            activePaths: ["/admin/exams"],
          },
        }
      : {}),
    "능력단위 관리": {
      path: "/admin/units",
      activePaths: ["/admin/units"],
    },
    "AI 문제 가져오기": {
      path: "/admin/question-imports",
      activePaths: ["/admin/question-imports"],
    },
    "문제 목록": {
      path: "/admin/questions",
      activePaths: ["/admin/questions"],
    },
  },
  "회원 관리": {
    "회원 조회": {
      path: "/admin/users",
      activePaths: ["/admin/users"],
    },
  },
  "학습 관리": {
    "학습 기록 조회": {
      path: "/admin/learn-records",
      activePaths: ["/admin/learn-records"],
    },
  },
  게시판: {
    "게시판 관리": {
      path: "/admin/notices",
      activePaths: ["/admin/notices"],
    },
  },
};
