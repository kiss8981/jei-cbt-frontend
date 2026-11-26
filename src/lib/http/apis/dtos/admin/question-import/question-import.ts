import type { ImportGroup } from "./review";

export const statusLabels = {
  CREATED: "업로드 전",
  QUEUED: "분석 대기",
  EXTRACTING: "원문 읽는 중",
  ANALYZING: "문항 분석 중",
  MATCHING: "유사 문제 검색",
  REVIEW_READY: "검토 가능",
  FAILED: "실패",
  WAITING_AI: "AI 대기",
  CANCELED: "취소",
  EXPIRED: "만료",
  COMPLETED: "종료",
} as const;
export type JobStatus = keyof typeof statusLabels;
export interface AiStatus {
  available: boolean;
  loggedIn: boolean;
  model: string | null;
  cliVersion: string | null;
  message: string;
}
export interface ImportSection {
  id: number;
  label: string;
  kind: string;
  round: string | null;
  subject: string | null;
  suggestedUnitName: string | null;
  suggestedUnitId: number | null;
  unitId: number | null;
  newUnitName: string | null;
  expectedCount: number | null;
  itemCount: number | null;
}
export interface Reconciliation {
  sectionId: number;
  label: string;
  expected: number;
  found: number;
  both: number;
  bodyOnly: string[];
  answerOnly: string[];
  unsupported: number;
}
export interface ImportCommit {
  id: number;
  adminId: number;
  createdAt: string;
  result: { questionIds: number[]; skippedItemIds: number[]; count: number };
}
export interface ImportJob {
  id: number;
  adminId: number;
  uploader?: string | null;
  originalName: string;
  answerFileName?: string | null;
  fileType: "HWPX" | "PDF";
  status: JobStatus;
  stage?: string | null;
  createdAt: string;
  progress?: { stage: string; done: number; total: number; message: string } | null;
  defaultUnitId?: number | null;
  lastReviewedItemId?: number | null;
  expiresAt: string;
  startedAt?: string | null;
  resumeAfter?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  stats?: { found?: number; unsupported?: number; registered?: number } | null;
  groups?: ImportGroup[];
  sections: ImportSection[];
  reconciliation: Reconciliation[];
  commits: ImportCommit[];
}
export interface UploadFileInput {
  fileName: string;
  fileSize: number;
  mimeType: string;
  sha256?: string;
}
export interface UploadTarget {
  url: string;
  key: string;
  contentType: string;
}
export interface ImportCreateResult {
  jobId: number;
  questionUpload: UploadTarget;
  answerUpload?: UploadTarget | null;
  duplicateOfJobId?: number | null;
  expiresAt: string;
}
