"use client";

import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../dialog";
import { getImageUrl } from "@/utils/image-url";
import { hideLeadingSetHeading } from "@/utils/set-heading";

export interface QuestionPhoto {
  id: number;
  key: string;
  url?: string;
  originalFileName?: string;
  orderIndex?: number;
}

export interface QuestionGroupData {
  id: number;
  title: string | null;
  passage: string | null;
  photos: QuestionPhoto[];
}

export const questionImageUrl = (photo: Pick<QuestionPhoto, "key" | "url">) =>
  photo.url ?? getImageUrl(photo.key);

export function QuestionPhotoGrid({ photos }: { photos?: QuestionPhoto[] | null }) {
  if (!photos?.length) return null;
  return (
    // 그림이 한 장이면 한 칸으로 넓게 보여 준다(표·문서 그림의 글자가 읽히도록).
    <div className={photos.length === 1 ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
      {[...photos]
        .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
        .map((photo) => {
          const label = photo.originalFileName || `문제 이미지 ${photo.id}`;
          const url = questionImageUrl(photo);
          return (
            <Dialog key={photo.id}>
              <DialogTrigger asChild>
                <button
                  type="button"
                  aria-label={`${label} 확대`}
                  className="rounded-lg border bg-muted/20 focus-visible:ring-2"
                >
                  <img
                    src={url}
                    alt={label}
                    // 한 장이면 원본 크기까지만 보여 주고(억지로 늘리지 않음), 칸보다 크면 줄인다.
                    className={
                      photos.length === 1
                        ? "mx-auto block h-auto max-h-[36rem] w-auto max-w-full object-contain"
                        : "max-h-80 w-full object-contain"
                    }
                    loading="lazy"
                  />
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] sm:max-w-[90vw]">
                <DialogTitle>문제 이미지</DialogTitle>
                <div className="max-h-[78vh] overflow-auto">
                  <img src={url} alt={label} className="mx-auto max-w-none" />
                </div>
              </DialogContent>
            </Dialog>
          );
        })}
    </div>
  );
}

/**
 * 세트 공통 지문과 그림. 학생 화면(응시·결과·오답 복습)과 관리자 미리보기가 함께 쓴다.
 * 문제는 무작위로 나오므로 원본 번호가 든 세트 제목은 보여 주지 않는다.
 * 관리자용 세트 이름표는 관리자 화면에서 따로 그린다.
 */
export function QuestionGroupCard({ group }: { group: QuestionGroupData }) {
  const passage = hideLeadingSetHeading(group.passage);
  if (!passage.trim() && !group.photos?.length) return null;
  return (
    <section aria-label="함께 보는 자료" className="space-y-3 rounded-lg border bg-muted/30 p-4">
      {passage.trim() && (
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{passage}</p>
      )}
      <QuestionPhotoGrid photos={group.photos} />
    </section>
  );
}
