import { QuestionType } from "../../common/question-type.enum";

export interface ImportIssue {
  code: string;
  severity: "error" | "warning" | "info";
  field?: string;
  message: string;
  data?: Record<string, unknown>;
}
export interface ImportDraftAnswer {
  content: string;
  isCorrect: boolean;
  orderIndex: number;
  rightContent?: string;
  assetId?: number | null;
}
export interface ImportDraft {
  type: QuestionType;
  title: string;
  additionalText: string | null;
  explanation: string | null;
  answers: ImportDraftAnswer[];
  photoAssetIds: number[];
}
export type ReviewStatus =
  | "PENDING"
  | "APPROVED"
  | "HELD"
  | "EXCLUDED"
  | "REGISTERED";
export type ReviewBucket = "todo" | "later" | "done" | "skipped";
export type ReviewCounts = Record<
  ReviewBucket | "todoClean" | "waiting" | "registered" | "supportedTotal",
  number
>;
export type AnswerStatus =
  | "AGREED"
  | "SINGLE"
  | "PARTIAL_MISSING"
  | "CONFLICT"
  | "NONE"
  | "MANUAL";
export interface AnswerEvidence {
  source: string;
  label: string;
  raw: string;
  normalized: string;
  ref?:
    | { blockId: string; cell?: { r: number; c: number } }
    | { page: number; bbox: number[] }
    | null;
  confirmedBy?: number;
  confirmedAt?: string;
}
export interface ImportAsset {
  id: number;
  kind: string;
  width?: number;
  height?: number;
  url?: string;
  expiresAt?: string;
  sourceRef?: { pageAssetId?: number; bbox?: number[] };
}
export interface ImportPdfPage {
  page: number;
  assetId: number;
  width: number;
  height: number;
  bbox: number[];
  label?: string;
}
export interface ImportDuplicate {
  grade:
    | "SAME_UNIT_EXACT"
    | "OTHER_UNIT_EXACT"
    | "ANSWER_MISMATCH"
    | "NEAR"
    | "HINT";
  score: number;
  notes: string[];
  questionId?: number;
  itemId?: number;
  existing?: {
    title: string;
    answers: { content: string; isCorrect: boolean }[];
  } | null;
  item?: {
    title: string;
    answers: { content: string; isCorrect: boolean }[];
  } | null;
}
export interface ImportItemList {
  id: number;
  sectionId: number;
  sectionLabel: string;
  sourceNumber: string;
  title: string;
  version: number;
  support: "SUPPORTED" | "UNSUPPORTED";
  unsupportedReason: string | null;
  reviewStatus: ReviewStatus;
  issues: ImportIssue[];
  answerStatus: AnswerStatus;
  duplicates: ImportDuplicate[];
  createdQuestionId?: number | null;
}
export type SourceBlock =
  | {
      id: string;
      kind: "para";
      text: string;
      inlineImages?: { assetId: number; offset: number }[];
    }
  | { id: string; kind: "image"; assetId: number }
  | { id: string; kind: "box"; text: string; children: SourceBlock[] }
  | {
      id: string;
      kind: "table";
      rows: number;
      cols: number;
      renderAssetId: number | null;
      cells: {
        r: number;
        c: number;
        rowSpan: number;
        colSpan: number;
        text: string;
        children: SourceBlock[];
      }[];
    }
  | { id: string; kind: "pageBreak" };
export interface ImportGroup {
  id: number;
  version: number;
  title: string | null;
  passage: string | null;
  assetIds: number[];
  createdGroupId?: number | null;
  liveVersion?: number;
  livePhotos?: {
    id: number;
    key: string;
    originalFileName?: string;
    orderIndex?: number;
  }[];
  members?: { id: number; sourceNumber: string; groupOrder: number }[];
  assets?: ImportAsset[];
  memberNumbers?: string[];
}
export interface ImportItem extends Omit<ImportItemList, "title"> {
  draft: ImportDraft;
  aiDraft: ImportDraft;
  stemReview?: { replacement: string; suggestion: string | null } | null;
  group: ImportGroup | null;
  unitId?: number | null;
  newUnitName?: string | null;
  groupOrder?: number | null;
  unit: {
    id: number | null;
    newName: string | null;
    name: string | null;
    isNew: boolean;
  };
  assets: ImportAsset[];
  source:
    | { kind: "HWPX"; blocks: SourceBlock[] }
    | { kind: "PDF"; blocks: SourceBlock[]; pages: ImportPdfPage[] };
  answerPages?: ImportPdfPage[];
  answerEvidence: AnswerEvidence[];
  answerSourceBlocks: SourceBlock[];
  confidence: number | null;
  metadata?: { subArea?: string; standard?: string } | null;
  duplicateDecision: "NONE" | "REGISTER" | "SKIP";
  prevId?: number | null;
  nextId?: number | null;
  position?: { index: number; total: number };
}
export interface ReviewList {
  items: ImportItemList[];
  totalCount: number;
  counts: ReviewCounts;
}
export interface UnsupportedImportItem {
  id: number;
  sectionLabel: string;
  sourceNumber: string;
  title: string;
  reasonLabel: string;
}
export type ReviewAction = "APPROVE" | "HOLD" | "EXCLUDE" | "RESET";
