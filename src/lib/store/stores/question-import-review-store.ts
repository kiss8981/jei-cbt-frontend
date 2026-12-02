import { create } from "zustand";
import type { ReviewBucket } from "@/lib/http/apis/dtos/admin/question-import/review";

interface ReviewState {
  jobId: number;
  phase: number;
  itemId: number | null;
  bucket: ReviewBucket;
  openJob: (jobId: number, itemId?: number | null) => void;
  phaseTo: (phase: number) => void;
  select: (itemId: number | null) => void;
  bucketTo: (bucket: ReviewBucket) => void;
}
export const useImportReviewStore = create<ReviewState>((set) => ({
  jobId: 0,
  phase: 1,
  itemId: null,
  bucket: "todo",
  openJob: (jobId, itemId) =>
    set((current) =>
      current.jobId === jobId
        ? current
        : {
            jobId,
            phase: itemId ? 2 : 1,
            itemId: itemId ? Number(itemId) : null,
            bucket: "todo",
          },
    ),
  phaseTo: (phase) => set({ phase }),
  select: (itemId) => set({ itemId, phase: 2 }),
  bucketTo: (bucket) => set({ bucket, itemId: null }),
}));
