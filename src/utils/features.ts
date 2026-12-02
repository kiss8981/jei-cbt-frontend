// 환경마다 켜고 끄는 기능 모음.

/**
 * 시험 기능(학생이 시험 유형과 시험을 고르고, 능력단위를 시험에 묶는 것)을 쓸지 정한다.
 * NEXT_PUBLIC_EXAM_ENABLED=false 로 빌드하면 꺼지고, 비워 두면 켜진 채(기존 동작)다.
 * 끄면 학생은 시험을 고르지 않고 바로 학습하고, 관리자 화면에서도 시험 메뉴와 항목이 빠진다.
 */
export const EXAM_ENABLED = process.env.NEXT_PUBLIC_EXAM_ENABLED !== "false";
