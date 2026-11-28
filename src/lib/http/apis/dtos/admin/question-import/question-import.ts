import type { ImportGroup } from "./review";

export const statusLabels = {
  CREATED: "파일 올리기 전",
  QUEUED: "분석 기다리는 중",
  EXTRACTING: "문서 읽는 중",
  ANALYZING: "문제 찾는 중",
  MATCHING: "비슷한 문제 찾는 중",
  REVIEW_READY: "확인할 수 있어요",
  FAILED: "분석 실패",
  WAITING_AI: "AI 기다리는 중",
  CANCELED: "취소함",
  EXPIRED: "보관 기한 지남",
  COMPLETED: "끝남",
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
