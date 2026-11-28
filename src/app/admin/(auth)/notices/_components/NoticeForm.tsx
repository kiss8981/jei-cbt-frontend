"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { NoticeEditor } from "./NoticeEditor";
import {
  createAdminNotice,
  getAdminNotice,
  updateAdminNotice,
} from "@/app/admin/_hooks/apis/useNotices";
import { toast } from "sonner";
import { AdminPageHeader } from "@/app/admin/_components/AdminPage";

export function NoticeForm({ noticeId }: { noticeId?: number }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [contentHtml, setContentHtml] = useState("<p></p>");
  const [assetIds, setAssetIds] = useState<number[]>([]);
  const [isPublished, setIsPublished] = useState(true);
  const [isLoading, setIsLoading] = useState(Boolean(noticeId));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!noticeId) return;
    getAdminNotice(noticeId)
      .then(notice => {
        setTitle(notice.title);
        setContentHtml(notice.contentHtml);
        setAssetIds(notice.assets.map(asset => asset.id));
        setIsPublished(notice.isPublished);
      })
      .catch(() => toast.error("게시글을 불러오지 못했어요."))
      .finally(() => setIsLoading(false));
  }, [noticeId]);

  const save = async () => {
    if (!title.trim()) {
      toast.error("제목을 써 주세요.");
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        title: title.trim(), contentHtml, isPublished, assetIds,
      };
      if (noticeId) await updateAdminNotice(noticeId, payload);
      else await createAdminNotice(payload);
      toast.success("게시글을 저장했어요.");
      router.push("/admin/notices");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="h-96 animate-pulse rounded-xl bg-muted" />;

  return (
    <div className="flex w-full max-w-5xl flex-col gap-6">
      <AdminPageHeader
        title={noticeId ? "게시글 고치기" : "게시글 쓰기"}
        back={{ href: "/admin/notices", label: "게시글 목록" }}
      >
        <Button type="button" variant="outline" onClick={() => router.push("/admin/notices")} disabled={isSaving}>취소</Button>
        <Button type="button" onClick={save} disabled={isSaving}>{isSaving ? "저장하는 중…" : "저장"}</Button>
      </AdminPageHeader>
      <div className="space-y-2">
        <Label htmlFor="notice-title">제목</Label>
        <Input id="notice-title" maxLength={200} value={title} onChange={event => setTitle(event.target.value)} placeholder="게시글 제목을 써 주세요." />
      </div>
      <div className="flex items-center justify-between gap-4 rounded-xl border p-4">
        <div><Label htmlFor="notice-visible" className="text-base font-medium">학생에게 보이기</Label><div className="mt-1 text-sm text-muted-foreground">켜 두면 학생 게시판에 보이고, 끄면 숨겨져요.</div></div>
        <Switch id="notice-visible" checked={isPublished} onCheckedChange={setIsPublished} />
      </div>
      <div className="space-y-2">
        <Label>본문과 첨부 파일</Label>
        <NoticeEditor content={contentHtml} onChange={(html, ids) => { setContentHtml(html); setAssetIds(ids); }} />
        <p className="text-xs text-muted-foreground">파일 하나에 50MB까지, 게시글 하나에 10개까지 붙일 수 있어요.</p>
      </div>
    </div>
  );
}

