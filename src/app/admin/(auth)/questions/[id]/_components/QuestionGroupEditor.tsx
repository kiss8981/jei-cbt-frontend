"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  QuestionGroupCard,
  QuestionGroupData,
  questionImageUrl,
} from "@/components/ui/question/QuestionGroupCard";
import { adminHttp, BaseResponse } from "@/lib/http/admin-http";
import { uploadFileToS3, useS3PresignedUrls } from "@/app/admin/_hooks/apis/useUpload";

type Group = QuestionGroupData & {
  version: number;
  questions: { id: number; title: string; groupOrder: number }[];
};

/**
 * 세트 공통 지문·그림 카드와 [고치기] 하나. 고치기는 대화 상자에서 하고,
 * 저장할 때 버전을 함께 보내 다른 사람이 먼저 고쳤는지 서버가 확인한다.
 * beforeOpen이 false를 돌려주면(다른 문제를 고치는 중 등) 열지 않는다.
 */
export function QuestionGroupEditor({
  group,
  onSaved,
  beforeOpen,
}: {
  group: QuestionGroupData;
  onSaved: () => Promise<unknown>;
  beforeOpen?: () => Promise<boolean>;
}) {
  const [editing, setEditing] = useState<Group | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const { getPresignedUrls } = useS3PresignedUrls();
  const path = `/admin/question-groups/${group.id}`;

  async function open() {
    if (beforeOpen && !(await beforeOpen())) return;
    try {
      const { data } = await adminHttp.get<BaseResponse<Group>>(path);
      if (data.code !== 200) throw new Error(data.message);
      setRemoved([]);
      setEditing(data.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "세트 내용을 불러오지 못했어요.");
    }
  }

  async function add(file: File) {
    setBusy(true);
    try {
      const [upload] = await getPresignedUrls([file]);
      await uploadFileToS3(file, upload.uploadUrl);
      setEditing(
        (current) =>
          current && {
            ...current,
            photos: [...current.photos, { id: Number(upload.uploadId), key: upload.key }],
          }
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "그림을 올리지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!editing) return;
    setBusy(true);
    try {
      const changed =
        removed.length ||
        group.photos.map((p) => p.key).join() !== editing.photos.map((p) => p.key).join();
      const photos = changed
        ? [
            ...editing.photos.map(({ key }, index) => ({ key, orderIndex: index + 1 })),
            ...removed.map((key) => ({ key, orderIndex: 0, delete: true })),
          ]
        : undefined;
      const { data } = await adminHttp.put<BaseResponse<Group>>(path, {
        version: editing.version,
        title: editing.title,
        passage: editing.passage,
        photos,
      });
      if (data.code !== 200) throw new Error(data.message);
      await onSaved();
      setEditing(null);
      toast.success("함께 보는 지문과 그림을 고쳤어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={`group-${group.id}-title`} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`group-${group.id}-title`} className="text-lg font-semibold">
          함께 보는 지문과 그림
        </h2>
        <Button type="button" variant="outline" onClick={open}>
          고치기
        </Button>
      </div>
      <QuestionGroupCard group={group} />
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setEditing(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-auto sm:max-w-3xl">
          <DialogTitle>함께 보는 지문과 그림 고치기</DialogTitle>
          {editing && (
            <>
              <DialogDescription>
                고친 내용은 이 세트의 {editing.questions.length}문제에 모두 똑같이 보여요.
              </DialogDescription>
              <ol className="list-decimal pl-5 text-sm">
                {editing.questions.map((question) => (
                  <li key={question.id}>{question.title}</li>
                ))}
              </ol>
              <label className="grid gap-1 text-sm font-medium">
                세트 이름표 (관리자 화면에만 보여요)
                <Input
                  value={editing.title ?? ""}
                  placeholder="예: 21~24번"
                  onChange={(event) =>
                    setEditing({ ...editing, title: event.target.value })
                  }
                />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                함께 보는 지문
                <Textarea
                  className="min-h-40"
                  value={editing.passage ?? ""}
                  onChange={(event) =>
                    setEditing({ ...editing, passage: event.target.value })
                  }
                />
              </label>
              <div className="grid gap-2">
                <p className="text-sm font-medium">함께 보는 그림</p>
                {!editing.photos.length && (
                  <p className="text-sm text-muted-foreground">붙은 그림이 없어요.</p>
                )}
                {/* 그림은 학생 화면과 같은 크기로 보여 준다. 내용을 읽으면서 고칠 수 있어야 한다. */}
                {editing.photos.map((photo, index) => (
                  <div key={photo.key} className="grid gap-2 rounded-lg border p-3">
                    <img
                      alt={`함께 보는 그림 ${index + 1}`}
                      className="max-h-80 w-full rounded-md bg-muted/20 object-contain"
                      src={questionImageUrl(photo)}
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      {editing.photos.length > 1 && index > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const photos = [...editing.photos];
                            [photos[index - 1], photos[index]] = [
                              photos[index],
                              photos[index - 1],
                            ];
                            setEditing({ ...editing, photos });
                          }}
                        >
                          앞으로 옮기기
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (!photo.key.startsWith("tmp/"))
                            setRemoved((keys) => [...keys, photo.key]);
                          setEditing({
                            ...editing,
                            photos: editing.photos.filter(
                              (candidate) => candidate.key !== photo.key
                            ),
                          });
                        }}
                      >
                        그림 빼기
                      </Button>
                    </div>
                  </div>
                ))}
                {/* 브라우저 기본 "파일 선택" 칸 대신, 무엇을 하는지 적힌 버튼으로 보여 준다. */}
                <label
                  className={`inline-flex h-9 w-fit cursor-pointer items-center rounded-md border px-3 text-sm font-medium hover:bg-accent focus-within:ring-2 focus-within:ring-ring ${busy ? "pointer-events-none opacity-50" : ""}`}
                >
                  {busy ? "올리는 중…" : "그림 넣기"}
                  <input
                    aria-label="함께 보는 그림 고르기"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={busy}
                    onChange={(event) => {
                      const input = event.target;
                      const file = input.files?.[0];
                      // 같은 파일을 다시 고를 수 있게 비운다.
                      input.value = "";
                      if (file) void add(file);
                    }}
                  />
                </label>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setEditing(null)}
                >
                  취소
                </Button>
                <Button type="button" disabled={busy} onClick={save}>
                  저장
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
